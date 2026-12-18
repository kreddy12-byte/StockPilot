/**
 * Realistic catalog for the StockPilot demo.
 * Loaded only by `npm run seed`. Category names are resolved to that user's
 * categories. Supplier is stored as text on the product.
 */

export const demoUser = {
  name: "Ava Patel",
  email: "ava.patel@stockpilot.demo",
};

export const categories = [
  { name: "Electronics", description: "Cables, storage, and small devices" },
  { name: "Office Supplies", description: "Paper, writing tools, and notebooks" },
  { name: "Packaging", description: "Boxes, tape, and protective wrap" },
  { name: "Safety", description: "Gloves, eye protection, and site gear" },
  { name: "Tools", description: "Hand tools for warehouse and bench work" },
];

export const suppliers = [
  {
    name: "Northwind Components",
    contactName: "Marcus Hale",
    email: "orders@northwind-components.example",
    phone: "312-555-0148",
    address: "480 W Kinzie St, Chicago, IL 60654",
  },
  {
    name: "Harbor Office Co.",
    contactName: "Lena Cho",
    email: "sales@harboroffice.example",
    phone: "206-555-0194",
    address: "1201 Alaskan Way, Seattle, WA 98101",
  },
  {
    name: "Summit Packaging",
    contactName: "Diego Morales",
    email: "hello@summitpackaging.example",
    phone: "214-555-0172",
    address: "2100 N Stemmons Fwy, Dallas, TX 75207",
  },
  {
    name: "Brightline Safety",
    contactName: "Priya Shah",
    email: "accounts@brightlinesafety.example",
    phone: "303-555-0160",
    address: "1700 Lincoln St, Denver, CO 80203",
  },
];

export const products = [
  { sku: "EL-USB-C-1M", name: "USB-C Cable 1m", category: "Electronics", supplier: "Northwind Components", price: 8.5, quantity: 180, reorderLevel: 40 },
  { sku: "EL-HDMI-2M", name: "HDMI Cable 2m", category: "Electronics", supplier: "Northwind Components", price: 12, quantity: 24, reorderLevel: 30 },
  { sku: "EL-HUB-4P", name: "USB 3 Hub 4-Port", category: "Electronics", supplier: "Northwind Components", price: 29, quantity: 0, reorderLevel: 15 },
  { sku: "EL-SSD-256", name: "SSD 256GB", category: "Electronics", supplier: "Northwind Components", price: 54, quantity: 42, reorderLevel: 10 },
  { sku: "OF-PPR-A4", name: "A4 Copy Paper (ream)", category: "Office Supplies", supplier: "Harbor Office Co.", price: 6.75, quantity: 320, reorderLevel: 80 },
  { sku: "OF-PN-BLK", name: "Ballpoint Pens (box)", category: "Office Supplies", supplier: "Harbor Office Co.", price: 4.25, quantity: 18, reorderLevel: 25 },
  { sku: "OF-NBK-A5", name: "A5 Notebook", category: "Office Supplies", supplier: "Harbor Office Co.", price: 3.4, quantity: 150, reorderLevel: 40 },
  { sku: "PK-BOX-SM", name: "Small Shipping Box", category: "Packaging", supplier: "Summit Packaging", price: 0.85, quantity: 900, reorderLevel: 200 },
  { sku: "PK-TAPE-48", name: "Packing Tape 48mm", category: "Packaging", supplier: "Summit Packaging", price: 2.1, quantity: 12, reorderLevel: 40 },
  { sku: "PK-BUB-10", name: "Bubble Wrap 10m", category: "Packaging", supplier: "Summit Packaging", price: 7.6, quantity: 64, reorderLevel: 20 },
  { sku: "SF-GLV-L", name: "Nitrile Gloves L (box)", category: "Safety", supplier: "Brightline Safety", price: 11.5, quantity: 75, reorderLevel: 20 },
  { sku: "SF-GOG-CLR", name: "Safety Glasses", category: "Safety", supplier: "Brightline Safety", price: 6.9, quantity: 0, reorderLevel: 12 },
  { sku: "TL-DRV-PH2", name: "Phillips Screwdriver PH2", category: "Tools", supplier: "Northwind Components", price: 5.8, quantity: 48, reorderLevel: 15 },
  { sku: "TL-TAP-5M", name: "Tape Measure 5m", category: "Tools", supplier: "Summit Packaging", price: 9.4, quantity: 33, reorderLevel: 10 },
  { sku: "TL-CUT-8", name: "Utility Knife", category: "Tools", supplier: "Brightline Safety", price: 4.15, quantity: 8, reorderLevel: 20 },
];
