import { describe, expect, it } from "vitest";
import { orderDiscountView } from "./orderUi";

describe("orderDiscountView", () => {
  it("shows each product when Novus stored line discounts", () => {
    const view = orderDiscountView({
      subtotal: 13789,
      discount: 2450,
      shipping: 0,
      total: 11339,
      items: [
        { name: "KETO Water", quantity: 1, unitPrice: 2990, lineTotal: 2990, discount: 500, payable: 2490 },
        { name: "PCOS Water", quantity: 1, unitPrice: 4000, lineTotal: 4000, discount: 250, payable: 3750 },
        { name: "Bundle", quantity: 1, unitPrice: 4800, lineTotal: 4800, discount: 700, payable: 4100 },
        { name: "FILVIC", quantity: 1, unitPrice: 1999, lineTotal: 1999, discount: 1000, payable: 999 },
      ],
    });
    expect(view.perItem).toBe(true);
    expect(view.gross).toBe(13789);
    expect(view.discount).toBe(2450);
    expect(view.total).toBe(11339);
    expect(view.lines.map((line) => line.payable)).toEqual([2490, 3750, 4100, 999]);
  });

  it("shows the order total when lines have no discount", () => {
    const view = orderDiscountView({
      subtotal: 2990,
      discount: 200,
      shipping: 150,
      total: 2940,
      promoCode: "SAVE",
      items: [
        { name: "KETO Water", quantity: 1, unitPrice: 2990, lineTotal: 2990, discount: 0, payable: 2990 },
      ],
    });
    expect(view.perItem).toBe(false);
    expect(view.discount).toBe(200);
    expect(view.promoCode).toBe("SAVE");
    expect(view.total).toBe(2940);
  });
});
