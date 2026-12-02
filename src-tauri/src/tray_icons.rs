use std::sync::OnceLock;
use tauri::image::Image;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TrayVisualState {
    Inactive,
    Active,
    Testing,
}

struct CachedTrayIcons {
    width: u32,
    height: u32,
    inactive: Vec<u8>,
    active: Vec<u8>,
    testing: Vec<u8>,
}

static TRAY_ICONS: OnceLock<Option<CachedTrayIcons>> = OnceLock::new();

fn blend_pixel(buf: &mut [u8], idx: usize, r: u8, g: u8, b: u8, alpha: f32) {
    let a = alpha.clamp(0.0, 1.0);
    if a <= 0.0 {
        return;
    }
    let inv = 1.0 - a;
    let dst_r = buf[idx] as f32;
    let dst_g = buf[idx + 1] as f32;
    let dst_b = buf[idx + 2] as f32;
    let dst_a = buf[idx + 3] as f32 / 255.0;

    let out_a = a + dst_a * inv;
    if out_a <= 0.0 {
        return;
    }

    let out_r = (r as f32 * a + dst_r * dst_a * inv) / out_a;
    let out_g = (g as f32 * a + dst_g * dst_a * inv) / out_a;
    let out_b = (b as f32 * a + dst_b * dst_a * inv) / out_a;

    buf[idx] = out_r.round().clamp(0.0, 255.0) as u8;
    buf[idx + 1] = out_g.round().clamp(0.0, 255.0) as u8;
    buf[idx + 2] = out_b.round().clamp(0.0, 255.0) as u8;
    buf[idx + 3] = (out_a * 255.0).round().clamp(0.0, 255.0) as u8;
}

fn draw_circle(
    buf: &mut [u8],
    width: u32,
    height: u32,
    cx: f32,
    cy: f32,
    radius: f32,
    color: (u8, u8, u8),
) {
    for y in 0..height {
        for x in 0..width {
            let dx = x as f32 + 0.5 - cx;
            let dy = y as f32 + 0.5 - cy;
            let dist = (dx * dx + dy * dy).sqrt();
            let coverage = (radius + 0.6 - dist).clamp(0.0, 1.0);
            if coverage > 0.0 {
                let idx = ((y * width + x) * 4) as usize;
                blend_pixel(buf, idx, color.0, color.1, color.2, coverage);
            }
        }
    }
}

fn draw_ring(
    buf: &mut [u8],
    width: u32,
    height: u32,
    cx: f32,
    cy: f32,
    outer_r: f32,
    inner_r: f32,
    color: (u8, u8, u8),
) {
    for y in 0..height {
        for x in 0..width {
            let dx = x as f32 + 0.5 - cx;
            let dy = y as f32 + 0.5 - cy;
            let dist = (dx * dx + dy * dy).sqrt();
            let outer_cov = (outer_r + 0.55 - dist).clamp(0.0, 1.0);
            let inner_cov = (dist - (inner_r - 0.55)).clamp(0.0, 1.0);
            let coverage = outer_cov.min(inner_cov);
            if coverage > 0.0 {
                let idx = ((y * width + x) * 4) as usize;
                blend_pixel(buf, idx, color.0, color.1, color.2, coverage);
            }
        }
    }
}

fn build_icons() -> Option<CachedTrayIcons> {
    let base = Image::from_bytes(include_bytes!("../icons/32x32.png")).ok()?;
    let width = base.width();
    let height = base.height();
    let base_rgba = base.rgba().to_vec();

    let cx = width as f32 * 0.76;
    let cy = height as f32 * 0.76;
    let outer_border = width as f32 * 0.21;
    let dot_radius = width as f32 * 0.135;

    // 1. Active: crisp full-contrast monochrome logo + high-contrast pure white solid dot
    let mut active = base_rgba.clone();
    draw_circle(&mut active, width, height, cx, cy, outer_border, (9, 9, 11));
    draw_circle(
        &mut active,
        width,
        height,
        cx,
        cy,
        dot_radius,
        (255, 255, 255),
    );

    // 2. Inactive: subtly muted logo luminance + dark hollow zinc ring so idle vs active is obvious at 16px
    let mut inactive = base_rgba.clone();
    for px in inactive.chunks_exact_mut(4) {
        if px[3] > 0 {
            let r = px[0] as f32;
            let g = px[1] as f32;
            let b = px[2] as f32;
            let luma = 0.299 * r + 0.587 * g + 0.114 * b;
            if luma > 80.0 {
                px[0] = (r * 0.62).round() as u8;
                px[1] = (g * 0.62).round() as u8;
                px[2] = (b * 0.62).round() as u8;
            }
        }
    }
    draw_circle(
        &mut inactive,
        width,
        height,
        cx,
        cy,
        outer_border,
        (9, 9, 11),
    );
    draw_ring(
        &mut inactive,
        width,
        height,
        cx,
        cy,
        dot_radius,
        dot_radius * 0.52,
        (161, 161, 170),
    );

    // 3. Testing: full-contrast logo + white hollow ring with center core
    let mut testing = base_rgba;
    draw_circle(
        &mut testing,
        width,
        height,
        cx,
        cy,
        outer_border,
        (9, 9, 11),
    );
    draw_ring(
        &mut testing,
        width,
        height,
        cx,
        cy,
        dot_radius + 0.4,
        dot_radius * 0.55,
        (255, 255, 255),
    );
    draw_circle(
        &mut testing,
        width,
        height,
        cx,
        cy,
        dot_radius * 0.32,
        (255, 255, 255),
    );

    Some(CachedTrayIcons {
        width,
        height,
        inactive,
        active,
        testing,
    })
}

pub fn icon_for_state(state: TrayVisualState) -> Option<Image<'static>> {
    let cache = TRAY_ICONS.get_or_init(build_icons).as_ref()?;
    let bytes = match state {
        TrayVisualState::Active => cache.active.clone(),
        TrayVisualState::Inactive => cache.inactive.clone(),
        TrayVisualState::Testing => cache.testing.clone(),
    };
    Some(Image::new_owned(bytes, cache.width, cache.height))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn generates_distinct_32x32_tray_icons() {
        let active = icon_for_state(TrayVisualState::Active).expect("active icon");
        let inactive = icon_for_state(TrayVisualState::Inactive).expect("inactive icon");
        let testing = icon_for_state(TrayVisualState::Testing).expect("testing icon");

        assert_eq!(active.width(), 32);
        assert_eq!(active.height(), 32);
        assert_eq!(active.rgba().len(), 32 * 32 * 4);
        assert_eq!(inactive.rgba().len(), 32 * 32 * 4);
        assert_eq!(testing.rgba().len(), 32 * 32 * 4);

        assert_ne!(active.rgba(), inactive.rgba());
        assert_ne!(active.rgba(), testing.rgba());
        assert_ne!(inactive.rgba(), testing.rgba());
    }
}
