/// Case-insensitive conversation title matching.
pub fn matches_title(title: &str, query: &str) -> bool {
    title.to_lowercase().contains(&query.trim().to_lowercase())
}

// The host owns each allocation until release is called.
#[no_mangle]
pub extern "C" fn allocate(length: usize) -> *mut u8 {
    Box::into_raw(vec![0u8; length].into_boxed_slice()) as *mut u8
}

#[no_mangle]
pub unsafe extern "C" fn release(pointer: *mut u8, length: usize) {
    drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(pointer, length)));
}

/// Both buffers must be live allocations made by allocate.
#[no_mangle]
pub unsafe extern "C" fn title_matches(
    title: *const u8, title_length: usize, query: *const u8, query_length: usize,
) -> u32 {
    let title = std::slice::from_raw_parts(title, title_length);
    let query = std::slice::from_raw_parts(query, query_length);
    match (std::str::from_utf8(title), std::str::from_utf8(query)) {
        (Ok(title), Ok(query)) => u32::from(matches_title(title, query)),
        _ => 0,
    }
}

#[cfg(test)]
mod tests {
    use super::matches_title;

    #[test]
    fn matches_trimmed_unicode_queries() {
        assert!(matches_title("Résumé notes", "  RÉSUMÉ "));
        assert!(matches_title("Anything", ""));
        assert!(!matches_title("Planning", "budget"));
    }
}
