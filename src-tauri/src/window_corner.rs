//! The radius of the window's own corner, in logical pixels. The OS draws that
//! corner and its size changes with the OS and its version (Windows 11 rounds
//! by 8px, Windows 10 not at all, each macOS release by its own amount), so the
//! app asks instead of assuming. A button in the corner takes this radius less
//! its inset, so the two curves are concentric.

#[tauri::command]
pub fn window_corner(window: tauri::WebviewWindow) -> f64 {
    radius(&window)
}

#[cfg(windows)]
fn radius(window: &tauri::WebviewWindow) -> f64 {
    use windows_sys::Win32::Graphics::Dwm::{
        DwmGetWindowAttribute, DWMWA_WINDOW_CORNER_PREFERENCE, DWMWCP_DONOTROUND, DWMWCP_ROUNDSMALL,
    };
    let Ok(handle) = window.hwnd() else { return 0.0 };
    let mut preference: i32 = 0;
    // Windows 10 does not know the attribute and fails: its corners are square.
    let result = unsafe {
        DwmGetWindowAttribute(
            handle.0 as _,
            DWMWA_WINDOW_CORNER_PREFERENCE as u32,
            (&mut preference as *mut i32).cast(),
            size_of::<i32>() as u32,
        )
    };
    if result != 0 {
        return 0.0;
    }
    // Sizes from the DWM_WINDOW_CORNER_PREFERENCE documentation.
    match preference {
        DWMWCP_DONOTROUND => 0.0,
        DWMWCP_ROUNDSMALL => 4.0,
        _ => 8.0,
    }
}

#[cfg(target_os = "macos")]
fn radius(window: &tauri::WebviewWindow) -> f64 {
    use objc2::{msg_send, runtime::AnyObject, sel};
    let Ok(pointer) = window.ns_window() else { return 0.0 };
    let ns_window = pointer.cast::<AnyObject>();
    // A private AppKit method (`d16@0:8`: it returns a double). Checked before
    // the call, so a macOS without it gives a square corner, not a crash.
    unsafe {
        let known: bool = msg_send![ns_window, respondsToSelector: sel!(_cornerRadius)];
        if !known {
            return 0.0;
        }
        msg_send![ns_window, _cornerRadius]
    }
}

// The window manager draws the corner, and does not say how.
#[cfg(target_os = "linux")]
fn radius(_window: &tauri::WebviewWindow) -> f64 {
    0.0
}
