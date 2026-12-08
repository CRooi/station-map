#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" {
                    #[cfg(target_os = "macos")]
                    let result = {
                        use tauri::Manager;
                        window.app_handle().hide()
                    };
                    #[cfg(not(target_os = "macos"))]
                    let result = window.hide();

                    match result {
                        Ok(()) => api.prevent_close(),
                        Err(error) => eprintln!("Failed to hide the main window: {error}"),
                    }
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
