/**
 * Catalogue size, rounded down to the ten, for the copy ("${n}+ MCPs"). Kept
 * apart from seed-catalog.ts so client components can use it without shipping
 * the whole catalogue. catalog-size.test.ts fails when a new batch makes it stale.
 */
export const CATALOG_ROUNDED = 440;

/**
 * Safety cap on the rows the dashboard marketplace loads. It must stay well above
 * the catalogue: rows past it are missing from the page, its search and bundles.
 */
export const MARKETPLACE_ROW_CAP = 2000;
