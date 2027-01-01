import { describe, expect, it } from "vitest";
import {
  confirmationOrders,
  correctionIssues,
  duplicateGroups,
  holdOrders,
  needsCorrection,
  paymentVerification,
  paymentsToReview,
  queueCounts,
} from "./preprocessingUi";

const base = {
  _id: "1",
  orderNumber: "EL-1",
  status: "placed",
  paymentStatus: "unpaid",
  paymentMethod: "cod",
  total: 2990,
  items: [{ name: "KETO Water", quantity: 1 }],
  shippingAddress: {
    fullName: "Amina Khan",
    phone: "03001234567",
    line1: "House 12 Street 4",
    city: "Lahore",
  },
  contactEmail: "amina@example.com",
};

describe("preprocessingUi", () => {
  it("groups same customer, items, and total as duplicates", () => {
    const groups = duplicateGroups([
      base,
      { ...base, _id: "2", orderNumber: "EL-2" },
      { ...base, _id: "3", orderNumber: "EL-3", total: 1000 },
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].orders).toHaveLength(2);
    expect(groups[0].likelihood).toBe("Very likely");
    expect(groups[0].why).toContain("Same email");
  });

  it("flags unshippable name, phone, city, and address", () => {
    const bad = {
      ...base,
      shippingAddress: {
        fullName: "qwerty",
        phone: "string",
        line1: "abc",
        city: "x",
      },
    };
    expect(correctionIssues(bad)).toEqual(["Other", "Phone", "Address", "City"]);
    expect(needsCorrection([base, bad])).toHaveLength(1);
  });

  it("puts COD placed orders in confirmation and held orders in hold", () => {
    const held = { ...base, _id: "2", holdReason: "Call back", heldAt: new Date().toISOString() };
    expect(confirmationOrders([base, held])).toHaveLength(1);
    expect(holdOrders([base, held])).toHaveLength(1);
  });

  it("keeps unpaid prepaid orders in payment verification", () => {
    const prepaid = { ...base, paymentMethod: "jazzcash", paymentStatus: "pending" };
    expect(paymentVerification([prepaid], "pending")).toHaveLength(1);
    expect(confirmationOrders([prepaid])).toHaveLength(0);
  });

  it("builds the four payments-to-review tables", () => {
    const review = paymentsToReview(
      [
        { ...base, status: "delivered", paymentStatus: "paid" },
        { ...base, _id: "2", status: "cancelled", paymentStatus: "paid" },
      ],
      [
        { _id: "p1", status: "pending", amount: 500 },
        { _id: "p2", status: "paid", amount: 2990, orderId: "1", orderNumber: "EL-1" },
      ]
    );
    expect(review.receipts).toHaveLength(1);
    expect(review.deliveredCod).toHaveLength(1);
    expect(review.refunds).toHaveLength(1);
    expect(review.linked).toHaveLength(1);
    expect(queueCounts([base], []).confirmation).toBe(1);
  });
});
