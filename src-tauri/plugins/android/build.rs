const COMMANDS: &[&str] = &["set_system_bars", "set_back_navigation_enabled"];

fn main() {
    tauri_plugin::Builder::new(COMMANDS)
        .android_path("android")
        .build();
}
