import { BusinessRecord } from '../types/business';

/**
 * Normalize a string for comparison
 * - Converts to lowercase
 * - Trims whitespace
 * - Removes extra spaces
 * - Removes special characters
 */
function normalizeString(str: string | null): string {
    if (!str) return '';
    return str
        .toLowerCase()
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[^\w\s]/g, '');
}

/**
 * Generate a unique key for a business record
 * Uses canonical Place ID / Google Maps URL path, or normalized name + address/phone
 */
function generateRecordKey(record: BusinessRecord): string {
    // 1. Place ID is the most reliable unique identifier
    if (record.placeId) {
        return `place:${normalizeString(record.placeId)}`;
    }

    // 2. Canonical Google Maps URL (strip query params and hash)
    if (record.googleMapsUrl) {
        try {
            const url = new URL(record.googleMapsUrl);
            const canonicalPath = normalizeString(url.origin + url.pathname);
            if (canonicalPath) {
                return `url:${canonicalPath}`;
            }
        } catch {
            // Fallback if URL parsing fails
            const cleanUrl = record.googleMapsUrl.split('?')[0].split('#')[0];
            if (cleanUrl) {
                return `url:${normalizeString(cleanUrl)}`;
            }
        }
    }

    // 3. Secondary identifiers: name + (address or phone)
    const name = normalizeString(record.name);
    const address = normalizeString(record.address);
    const phone = normalizeString(record.phone);

    if (name && (address || phone)) {
        return `nap:${name}|${address || phone}`;
    }

    // Fallback: use name if available, otherwise full record
    if (name) {
        return `name:${name}`;
    }

    return JSON.stringify(record);
}

/**
 * Remove duplicate records from an array
 * Keeps the first occurrence of each unique record
 * 
 * @param records - Array of business records to deduplicate
 * @returns Deduplicated array of records
 */
export function dedupeRecords(records: BusinessRecord[]): BusinessRecord[] {
    const seen = new Set<string>();
    const unique: BusinessRecord[] = [];

    for (const record of records) {
        const key = generateRecordKey(record);

        if (!seen.has(key)) {
            seen.add(key);
            unique.push(record);
        }
    }

    return unique;
}

/**
 * Check if two records are duplicates
 */
export function areDuplicates(record1: BusinessRecord, record2: BusinessRecord): boolean {
    return generateRecordKey(record1) === generateRecordKey(record2);
}

/**
 * Merge two arrays of records and deduplicate
 */
export function mergeAndDedupe(existing: BusinessRecord[], newRecords: BusinessRecord[]): BusinessRecord[] {
    const combined = [...existing, ...newRecords];
    return dedupeRecords(combined);
}
