const SKU_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,39}$/;
const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;

function hasMarkup(value) {
  return value.includes("<") || value.includes(">");
}

export function skuError(value) {
  const sku = value.trim().toLocaleUpperCase("en-US");
  if (!SKU_PATTERN.test(sku)) return "SKU must be 2 to 40 letters, numbers, or hyphens.";
  return "";
}

export function productNameError(value) {
  const name = value.trim();
  if (hasMarkup(name)) return "Name cannot include < or >.";
  if (name.length < 2 || name.length > 120) return "Name must be 2 to 120 characters.";
  return "";
}

export function supplierError(value) {
  const supplier = value.trim();
  if (hasMarkup(supplier)) return "Supplier name cannot include < or >.";
  if (supplier.length > 120) return "Supplier name must be 120 characters or fewer.";
  return "";
}

export function priceError(value) {
  if (typeof value !== "string" || value.trim() === "") {
    return "Price must be a number from 0 to 999999.99 with at most two decimal places.";
  }
  const price = Number(value);
  const text = Number.isFinite(price) ? String(price) : "";
  if (!PRICE_PATTERN.test(text) || price < 0 || price > 999999.99) {
    return "Price must be a number from 0 to 999999.99 with at most two decimal places.";
  }
  return "";
}

export function wholeNumberError(value, minimum, maximum, message) {
  const text = String(value).trim();
  if (!/^\d+$/.test(text)) return message;
  const number = Number(text);
  if (!Number.isInteger(number) || number < minimum || number > maximum) return message;
  return "";
}

export function categoryNameError(value) {
  const name = value.trim();
  if (hasMarkup(name)) return "Name cannot include < or >.";
  if (name.length < 2 || name.length > 60) return "Name must be 2 to 60 characters.";
  return "";
}

export function descriptionError(value) {
  const description = value.trim();
  if (hasMarkup(description)) return "Description cannot include < or >.";
  if (description.length > 200) return "Description must be 200 characters or fewer.";
  return "";
}

export function noteError(value) {
  const note = value.trim();
  if (hasMarkup(note)) return "Note cannot include < or >.";
  if (note.length > 500) return "Note must be 500 characters or fewer.";
  return "";
}

export function parseWhole(value) {
  return Number(String(value).trim());
}
