use std::{fs, path::Path};

use tauri_plugin_dialog::DialogExt;
use tauri_plugin_sql::{Migration, MigrationKind};

const DATABASE_URL: &str = "sqlite:cryo-watch.db";

fn database_migrations() -> Vec<Migration> {
  vec![Migration {
    version: 1,
    description: "create_cryo_watch_history",
    sql: r#"
      CREATE TABLE IF NOT EXISTS import_batches (
        id TEXT PRIMARY KEY,
        file_name TEXT NOT NULL,
        file_hash TEXT NOT NULL,
        sheet_name TEXT NOT NULL DEFAULT '',
        imported_at TEXT NOT NULL,
        record_count INTEGER NOT NULL DEFAULT 0,
        ignored_rows INTEGER NOT NULL DEFAULT 0,
        header_row_index INTEGER,
        mappings_json TEXT NOT NULL DEFAULT '[]',
        missing_fields_json TEXT NOT NULL DEFAULT '[]',
        warnings_json TEXT NOT NULL DEFAULT '[]',
        UNIQUE(file_hash, sheet_name)
      );

      CREATE TABLE IF NOT EXISTS cryogen_records (
        id TEXT PRIMARY KEY,
        batch_id TEXT NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
        source_record_id TEXT NOT NULL,
        row_index INTEGER NOT NULL,
        original_order INTEGER NOT NULL,
        cryogen_type TEXT NOT NULL,
        date TEXT,
        start_time_minutes REAL,
        end_time_minutes REAL,
        duration_minutes REAL,
        before_percent REAL,
        after_percent REAL,
        stable_after_percent REAL,
        refill_amount_percent REAL,
        refill_rate REAL,
        helium_percent REAL,
        operator TEXT,
        temperature REAL,
        humidity REAL,
        compressor_seconds REAL,
        magnet_suspension TEXT,
        remark TEXT,
        raw_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS data_issues (
        id TEXT PRIMARY KEY,
        record_id TEXT NOT NULL REFERENCES cryogen_records(id) ON DELETE CASCADE,
        code TEXT NOT NULL,
        field TEXT,
        severity TEXT NOT NULL,
        message TEXT NOT NULL,
        raw_value_json TEXT,
        excluded_from_analysis INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_import_batches_imported_at ON import_batches(imported_at DESC);
      CREATE INDEX IF NOT EXISTS idx_cryogen_records_batch_id ON cryogen_records(batch_id);
      CREATE INDEX IF NOT EXISTS idx_cryogen_records_date ON cryogen_records(date);
      CREATE INDEX IF NOT EXISTS idx_data_issues_record_id ON data_issues(record_id);
    "#,
    kind: MigrationKind::Up,
  }]
}

#[tauri::command]
async fn save_export_file(
  app: tauri::AppHandle,
  default_file_name: String,
  bytes: Vec<u8>,
) -> Result<bool, String> {
  tauri::async_runtime::spawn_blocking(move || {
    let extension = Path::new(&default_file_name)
      .extension()
      .and_then(|value| value.to_str())
      .unwrap_or("xlsx")
      .to_ascii_lowercase();

    let dialog = app
      .dialog()
      .file()
      .set_title("Export CryoWatch data")
      .set_file_name(default_file_name);

    let dialog = match extension.as_str() {
      "csv" => dialog.add_filter("CSV", &["csv"]),
      "json" => dialog.add_filter("JSON", &["json"]),
      _ => dialog.add_filter("Excel Workbook", &["xlsx"]),
    };

    let Some(path) = dialog.blocking_save_file() else {
      return Ok(false);
    };

    let path = path.into_path().map_err(|error| error.to_string())?;
    fs::write(path, bytes).map_err(|error| error.to_string())?;
    Ok(true)
  })
  .await
  .map_err(|error| error.to_string())?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(
      tauri_plugin_sql::Builder::default()
        .add_migrations(DATABASE_URL, database_migrations())
        .build(),
    )
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![save_export_file])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
