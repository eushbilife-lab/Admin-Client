import { describe, expect, it } from "vitest";
import { csvCell, ordersToCsv } from "./ordersCsv";

describe("ordersCsv", () => {
  it("quotes cells that contain commas or quotes", () => {
    expect(csvCell("Lahore, Punjab")).toBe('"Lahore, Punjab"');
    expect(csvCell('He said "hi"')).toBe('"He said ""hi"""');
  });

  it("writes one row per order with money columns", () => {
    const csv = ordersToCsv([
      {
        orderNumber: "EL-1001",
        createdAt: "2026-12-30T06:13:00.000Z",
        shippingAddress: { fullName: "Test User", phone: "0300", city: "Lahore" },
        items: [{ name: "KETO Water", quantity: 1 }],
        subtotal: 10799,
        discount: 500,
        shipping: 0,
        total: 10299,
        paymentMethod: "cod",
        paymentStatus: "unpaid",
        status: "placed",
        promoCode: "",
      },
    ]);
    const lines = csv.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("Gross,Discount,Shipping,Total");
    expect(lines[1]).toContain("#EL-1001");
    expect(lines[1]).toContain("10799.00,500.00,0.00,10299.00");
  });
});
