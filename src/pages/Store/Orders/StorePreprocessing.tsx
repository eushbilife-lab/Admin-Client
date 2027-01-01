import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, IconButton, Tooltip } from "@mui/material";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import PageShell from "@core/templates/PageShell";
import StatusChip from "@core/templates/PageShell/StatusChip";
import TableWrapper from "@core/templates/TableWrapper";
import { useAppDispatch } from "redux/hooks";
import { storeOrderApi } from "redux/api/storeOrder/storeOrderApi";
import storeOrderService from "services/storeOrder.service";
import storePaymentService from "services/storePayment.service";
import ToasterService from "utils/toaster.util";
import { downloadOrdersCsv } from "./ordersCsv";
import {
  HOLD_AGE_FILTERS,
  PREPROCESS_QUEUES,
  confirmationOrders,
  correctionIssues,
  duplicateGroups,
  holdOrders,
  isPreprocessQueue,
  needsCorrection,
  paymentVerification,
  paymentsToReview,
  queueCounts,
  type HoldAgeFilter,
  type PreprocessQueue,
} from "./preprocessingUi";
import {
  courierStatusLabel,
  formatWhen,
  itemsSummary,
  methodLabel,
  moneyRs,
  orderNumberLabel,
  statusLabel,
  whatsappUrl,
} from "./orderUi";
import "../Store.css";

async function loadAllOrders(dispatch: ReturnType<typeof useAppDispatch>) {
  const rows: any[] = [];
  let page = 1;
  let total = Infinity;
  while (rows.length < total) {
    const result = await dispatch(
      storeOrderApi.endpoints.getAllStoreOrders.initiate(
        { page, page_size: 50, isDelete: false },
        { forceRefetch: true }
      )
    ).unwrap();
    const batch = result.orders || [];
    rows.push(...batch);
    total = Number(result.count) || 0;
    if (!batch.length) break;
    page += 1;
  }
  return rows;
}

async function loadAllPayments() {
  const rows: any[] = [];
  let page = 1;
  let total = Infinity;
  while (rows.length < total) {
    const [success] = await storePaymentService.getAll({
      page,
      page_size: 50,
      status: "all",
      method: "all",
    });
    const data = (success as any)?.data?.data || {};
    const batch = data.payments || [];
    rows.push(...batch);
    total = Number(data.pagination?.total ?? data.count ?? 0) || 0;
    if (!batch.length) break;
    page += 1;
  }
  return rows;
}

function customerName(order: any) {
  return order?.shippingAddress?.fullName || order?.customer?.name || "Customer";
}

function customerPhone(order: any) {
  return order?.shippingAddress?.phone || order?.customer?.phone || "";
}

function cityAddress(order: any) {
  const addr = order?.shippingAddress || {};
  return {
    city: [addr.city, addr.state].filter(Boolean).join(", ") || "—",
    line: [addr.line1, addr.line2].filter(Boolean).join(", ") || "—",
  };
}

export default function StorePreprocessing() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [params, setParams] = useSearchParams();
  const queueParam = params.get("queue");
  const queue: PreprocessQueue = isPreprocessQueue(queueParam) ? queueParam : "duplicate";
  const [orders, setOrders] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [payTab, setPayTab] = useState("pending");
  const [holdAge, setHoldAge] = useState<HoldAgeFilter>("all");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const [nextOrders, nextPayments] = await Promise.all([
        loadAllOrders(dispatch),
        loadAllPayments(),
      ]);
      setOrders(nextOrders);
      setPayments(nextPayments);
    } catch {
      if (!quiet) ToasterService.showError("Could not load pre-processing queues");
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(true), 8000);
    return () => window.clearInterval(timer);
  }, [load]);

  const counts = useMemo(() => queueCounts(orders, payments), [orders, payments]);
  const duplicates = useMemo(() => duplicateGroups(orders), [orders]);
  const corrections = useMemo(() => needsCorrection(orders), [orders]);
  const payRows = useMemo(
    () => paymentVerification(orders, payTab),
    [orders, payTab]
  );
  const review = useMemo(() => paymentsToReview(orders, payments), [orders, payments]);
  const confirmRows = useMemo(() => confirmationOrders(orders), [orders]);
  const heldRows = useMemo(() => holdOrders(orders, holdAge), [orders, holdAge]);

  const setQueue = (key: PreprocessQueue) => {
    setParams({ queue: key });
  };

  const openOrder = (id?: string) => {
    if (id) navigate(`/store/orders/${id}`);
  };

  const patchOrder = async (id: string, data: Record<string, unknown>, ok: string) => {
    setBusyId(id);
    const [, error] = await storeOrderService.update(id, data, dispatch);
    setBusyId("");
    if (error) ToasterService.showError("Update failed");
    else {
      ToasterService.showSuccess(ok);
      await load();
    }
  };

  const holdOrder = async (order: any) => {
    const reason = window.prompt("Hold reason", order.holdReason || "Follow up") || "";
    if (!reason.trim() || !order._id) return;
    await patchOrder(order._id, { holdReason: reason.trim() }, "Order held");
  };

  const exportQueue = () => {
    const rows =
      queue === "duplicate"
        ? duplicates.flatMap((group) => group.orders)
        : queue === "correction"
          ? corrections
          : queue === "payment"
            ? payRows
            : queue === "confirmation"
              ? confirmRows
              : queue === "hold"
                ? heldRows
                : [];
    if (!rows.length) {
      ToasterService.showError("No orders to export");
      return;
    }
    downloadOrdersCsv(rows, `eushbi-${queue}-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const active = PREPROCESS_QUEUES.find((item) => item.key === queue)!;

  return (
    <div className="store-orders-page">
      <PageShell
        kicker="Store"
        title="Pre-processing"
        subtitle="Duplicate, correction, payment, confirmation, and hold queues from live store orders."
        actions={
          <>
            {queue !== "review" ? (
              <Button
                variant="outlined"
                startIcon={<DownloadRoundedIcon />}
                onClick={exportQueue}
              >
                Export CSV
              </Button>
            ) : null}
            <Tooltip title="Refresh">
              <IconButton onClick={() => void load()} aria-label="Refresh queues">
                <RefreshRoundedIcon />
              </IconButton>
            </Tooltip>
          </>
        }
      >
        <div className="store-pp-queues">
          {PREPROCESS_QUEUES.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`store-pp-queue${queue === item.key ? " is-active" : ""}`}
              onClick={() => setQueue(item.key)}
            >
              <span>{item.label}</span>
              <strong>{counts[item.key]}</strong>
              <em>{item.hint}</em>
            </button>
          ))}
        </div>

        <div className="store-order-tabs" role="tablist" aria-label="Pre-processing queues">
          {PREPROCESS_QUEUES.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={queue === item.key}
              className={`store-order-tab${queue === item.key ? " is-active" : ""}`}
              onClick={() => setQueue(item.key)}
            >
              <span>{item.label}</span>
              <em className="store-order-tab__count">{counts[item.key]}</em>
            </button>
          ))}
        </div>

        <p className="store-pp-lead">
          {active.label}: {counts[queue]} waiting. {active.hint}.
        </p>

        <TableWrapper refreshing={loading && orders.length > 0}>
          {loading && orders.length === 0 ? (
            <p className="store-empty">Loading queues…</p>
          ) : queue === "duplicate" ? (
            <DuplicateTable
              groups={duplicates}
              onOpen={openOrder}
            />
          ) : queue === "correction" ? (
            <CorrectionTable rows={corrections} onOpen={openOrder} />
          ) : queue === "payment" ? (
            <>
              <div className="store-payment-filters" role="group" aria-label="Payment verification">
                {[
                  ["pending", "Pending verification"],
                  ["approved", "Approved"],
                  ["rejected", "Rejected"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`store-payment-filter${payTab === key ? " is-active" : ""}`}
                    onClick={() => setPayTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <PaymentTable rows={payRows} onOpen={openOrder} />
            </>
          ) : queue === "review" ? (
            <ReviewTables
              review={review}
              onOpenOrder={openOrder}
              onOpenPayment={(id) => id && navigate(`/store/payments/${id}`)}
            />
          ) : queue === "confirmation" ? (
            <ConfirmTable
              rows={confirmRows}
              busyId={busyId}
              onOpen={openOrder}
              onConfirm={(order) =>
                patchOrder(order._id, { status: "processing", holdReason: "" }, "Order confirmed")
              }
              onHold={holdOrder}
            />
          ) : (
            <>
              <div className="store-payment-filters" role="group" aria-label="Hold age">
                {HOLD_AGE_FILTERS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`store-payment-filter${holdAge === item.key ? " is-active" : ""}`}
                    onClick={() => setHoldAge(item.key)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <HoldTable
                rows={heldRows}
                busyId={busyId}
                onOpen={openOrder}
                onRelease={(order) =>
                  patchOrder(order._id, { holdReason: "" }, "Hold released")
                }
              />
            </>
          )}
        </TableWrapper>
      </PageShell>
    </div>
  );
}

function EmptyQueue({ title, body }: { title: string; body: string }) {
  return (
    <div className="store-pp-empty">
      <strong>{title}</strong>
      <p>{body}</p>
    </div>
  );
}

function DuplicateTable({
  groups,
  onOpen,
}: {
  groups: ReturnType<typeof duplicateGroups>;
  onOpen: (id?: string) => void;
}) {
  if (!groups.length) {
    return (
      <EmptyQueue
        title="No duplicate groups"
        body="Orders with the same customer, items, quantity, and total appear here for review."
      />
    );
  }
  return (
    <div className="store-pp-table-wrap">
      <table className="store-ol-table store-pp-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Placed</th>
            <th>Customer</th>
            <th>Why it was flagged</th>
            <th>Amount</th>
            <th>Products</th>
            <th>City & address</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group) =>
            group.orders.map((order) => {
              const place = cityAddress(order);
              return (
                <tr key={`${group.id}-${order._id}`}>
                  <td>
                    <div className="store-ol-primary">{orderNumberLabel(order.orderNumber)}</div>
                    <div className="store-ol-muted">{group.likelihood}</div>
                  </td>
                  <td>{formatWhen(order.createdAt)}</td>
                  <td>
                    <div className="store-ol-primary">{customerName(order)}</div>
                    <div className="store-ol-muted">{customerPhone(order) || "—"}</div>
                  </td>
                  <td>
                    <div className="store-ol-primary">
                      Matches {group.orders
                        .filter((row) => row._id !== order._id)
                        .map((row) => orderNumberLabel(row.orderNumber))
                        .join(", ")}
                    </div>
                    <div className="store-ol-muted">{group.why}</div>
                  </td>
                  <td>{moneyRs(order.total)}</td>
                  <td>{itemsSummary(order.items)}</td>
                  <td>
                    <div className="store-ol-primary">{place.city}</div>
                    <div className="store-ol-muted">{place.line}</div>
                  </td>
                  <td>
                    <StatusChip label={`${group.likelihood} duplicate`} tone="warn" />
                  </td>
                  <td>
                    <Button size="small" variant="outlined" onClick={() => onOpen(order._id)}>
                      View both orders
                    </Button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

function CorrectionTable({
  rows,
  onOpen,
}: {
  rows: any[];
  onOpen: (id?: string) => void;
}) {
  if (!rows.length) {
    return (
      <EmptyQueue
        title="Nothing needs correction"
        body="New orders with a name, phone, city or address that cannot be shipped appear here."
      />
    );
  }
  return (
    <div className="store-pp-table-wrap">
      <table className="store-ol-table store-pp-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>What's wrong</th>
            <th>Customer</th>
            <th>Phone</th>
            <th>Address</th>
            <th>City</th>
            <th>Status</th>
            <th>Amount</th>
            <th>Order date</th>
            <th>Courier</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((order) => {
            const addr = order.shippingAddress || {};
            return (
              <tr key={order._id}>
                <td className="store-ol-primary">{orderNumberLabel(order.orderNumber)}</td>
                <td>
                  <div className="store-pp-chips">
                    {correctionIssues(order).map((issue) => (
                      <span key={issue}>{issue}</span>
                    ))}
                  </div>
                </td>
                <td>{customerName(order)}</td>
                <td>{customerPhone(order) || "—"}</td>
                <td>{addr.line1 || "—"}</td>
                <td>{addr.city || "—"}</td>
                <td>{statusLabel(order.status)}</td>
                <td>{moneyRs(order.total)}</td>
                <td>{formatWhen(order.createdAt)}</td>
                <td>{courierStatusLabel(order)}</td>
                <td>
                  <Button size="small" variant="outlined" onClick={() => onOpen(order._id)}>
                    Open
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PaymentTable({
  rows,
  onOpen,
}: {
  rows: any[];
  onOpen: (id?: string) => void;
}) {
  if (!rows.length) {
    return (
      <EmptyQueue
        title="No orders pending payment verification"
        body="Prepaid card, JazzCash, and Easypaisa orders waiting on a payment check appear here."
      />
    );
  }
  return (
    <div className="store-pp-table-wrap">
      <table className="store-ol-table store-pp-table">
        <thead>
          <tr>
            <th>Order #</th>
            <th>Order date</th>
            <th>Customer</th>
            <th>What to check</th>
            <th>Amount</th>
            <th>Payment details</th>
            <th>Products</th>
            <th>City & address</th>
            <th>Channel</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((order) => {
            const place = cityAddress(order);
            return (
              <tr key={order._id}>
                <td className="store-ol-primary">{orderNumberLabel(order.orderNumber)}</td>
                <td>{formatWhen(order.createdAt)}</td>
                <td>
                  <div className="store-ol-primary">{customerName(order)}</div>
                  <div className="store-ol-muted">{customerPhone(order) || "—"}</div>
                </td>
                <td>Confirm {methodLabel(order.paymentMethod)} payment</td>
                <td>{moneyRs(order.total)}</td>
                <td>
                  {methodLabel(order.paymentMethod)} · {order.paymentStatus || "unpaid"}
                </td>
                <td>{itemsSummary(order.items)}</td>
                <td>
                  <div className="store-ol-primary">{place.city}</div>
                  <div className="store-ol-muted">{place.line}</div>
                </td>
                <td>{methodLabel(order.paymentMethod)}</td>
                <td>
                  <Button size="small" variant="outlined" onClick={() => onOpen(order._id)}>
                    Open
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ReviewTables({
  review,
  onOpenOrder,
  onOpenPayment,
}: {
  review: ReturnType<typeof paymentsToReview>;
  onOpenOrder: (id?: string) => void;
  onOpenPayment: (id?: string) => void;
}) {
  return (
    <div className="store-pp-review">
      <section>
        <h2>Receipts that name an order</h2>
        <p>Entered in Payments and not linked to the order. Until you decide, a parcel with a strong match cannot be booked or handed over.</p>
        {review.receipts.length ? (
          <div className="store-pp-table-wrap">
            <table className="store-ol-table store-pp-table">
              <thead>
                <tr>
                  <th>Receipt</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Reference</th>
                  <th>Amount</th>
                  <th>Order</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {review.receipts.map((payment) => (
                  <tr key={payment._id || payment.id}>
                    <td>{payment.paymentNo || "—"}</td>
                    <td>{formatWhen(payment.createdAt)}</td>
                    <td>{payment.user?.name || "—"}</td>
                    <td>{payment.providerRef || payment.title || "—"}</td>
                    <td>{moneyRs(payment.amount)}</td>
                    <td>{payment.orderNumber || "Not linked"}</td>
                    <td>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => onOpenPayment(payment._id || payment.id)}
                      >
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="store-empty">No receipts to review.</p>
        )}
      </section>

      <section>
        <h2>Delivered COD parcels already paid another way</h2>
        <p>The customer's invoice was paid outside the COD settlement. Check with the courier whether it also collected cash.</p>
        {review.deliveredCod.length ? (
          <div className="store-pp-table-wrap">
            <table className="store-ol-table store-pp-table">
              <thead>
                <tr>
                  <th>Parcel</th>
                  <th>Order</th>
                  <th>Courier</th>
                  <th>Told to collect</th>
                  <th>Still open on invoice</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {review.deliveredCod.map((order) => (
                  <tr key={order._id}>
                    <td>{order.novusTrackingNumber || orderNumberLabel(order.orderNumber)}</td>
                    <td>{orderNumberLabel(order.orderNumber)}</td>
                    <td>{courierStatusLabel(order)}</td>
                    <td>{moneyRs(order.total)}</td>
                    <td>{moneyRs(0)}</td>
                    <td>
                      <Button size="small" variant="outlined" onClick={() => onOpenOrder(order._id)}>
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="store-empty">No parcels to review.</p>
        )}
      </section>

      <section>
        <h2>Refunds owed</h2>
        <p>The customer has paid more than the order is worth now. Nothing is paid back until someone issues the refund here or on the order.</p>
        {review.refunds.length ? (
          <div className="store-pp-table-wrap">
            <table className="store-ol-table store-pp-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Owed to customer</th>
                  <th>Why</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {review.refunds.map((order) => (
                  <tr key={order._id}>
                    <td>{orderNumberLabel(order.orderNumber)}</td>
                    <td>{moneyRs(order.total)}</td>
                    <td>Cancelled after payment</td>
                    <td>
                      <Button size="small" variant="outlined" onClick={() => onOpenOrder(order._id)}>
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="store-empty">No refunds owed.</p>
        )}
      </section>

      <section>
        <h2>Linked receipts</h2>
        <p>Paid receipts already tied to a store order.</p>
        {review.linked.length ? (
          <div className="store-pp-table-wrap">
            <table className="store-ol-table store-pp-table">
              <thead>
                <tr>
                  <th>Receipt</th>
                  <th>Order</th>
                  <th>Amount</th>
                  <th>Paid</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {review.linked.map((payment) => (
                  <tr key={payment._id || payment.id}>
                    <td>{payment.paymentNo || "—"}</td>
                    <td>{payment.orderNumber || "—"}</td>
                    <td>{moneyRs(payment.amount)}</td>
                    <td>{formatWhen(payment.paidAt)}</td>
                    <td>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => onOpenPayment(payment._id || payment.id)}
                      >
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="store-empty">No linked receipts.</p>
        )}
      </section>
    </div>
  );
}

function ConfirmTable({
  rows,
  busyId,
  onOpen,
  onConfirm,
  onHold,
}: {
  rows: any[];
  busyId: string;
  onOpen: (id?: string) => void;
  onConfirm: (order: any) => void;
  onHold: (order: any) => void;
}) {
  if (!rows.length) {
    return (
      <EmptyQueue
        title="No orders waiting for confirmation"
        body="COD orders stay here until the customer confirms or you reserve them."
      />
    );
  }
  return (
    <div className="store-pp-table-wrap">
      <table className="store-ol-table store-pp-table">
        <thead>
          <tr>
            <th>Order #</th>
            <th>Order date</th>
            <th>Customer</th>
            <th>Products</th>
            <th>Amount</th>
            <th>Payment</th>
            <th>City & address</th>
            <th>WhatsApp</th>
            <th>Remarks</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((order) => {
            const place = cityAddress(order);
            const wa = whatsappUrl(
              customerPhone(order),
              `Please confirm your Eushbi Life order ${orderNumberLabel(order.orderNumber)}.`
            );
            return (
              <tr key={order._id}>
                <td className="store-ol-primary">{orderNumberLabel(order.orderNumber)}</td>
                <td>{formatWhen(order.createdAt)}</td>
                <td>
                  <div className="store-ol-primary">{customerName(order)}</div>
                  <div className="store-ol-muted">{customerPhone(order) || "—"}</div>
                </td>
                <td>{itemsSummary(order.items)}</td>
                <td>{moneyRs(order.total)}</td>
                <td>{methodLabel(order.paymentMethod)}</td>
                <td>
                  <div className="store-ol-primary">{place.city}</div>
                  <div className="store-ol-muted">{place.line}</div>
                </td>
                <td>
                  {wa ? (
                    <a href={wa} target="_blank" rel="noreferrer">
                      Open WhatsApp
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td>{order.notes || order.novusErpStatus || "—"}</td>
                <td>
                  <div className="store-pp-actions">
                    <Button
                      size="small"
                      variant="contained"
                      disabled={busyId === order._id}
                      onClick={() => onConfirm(order)}
                    >
                      Confirm
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={busyId === order._id}
                      onClick={() => onHold(order)}
                    >
                      Hold
                    </Button>
                    <Button size="small" onClick={() => onOpen(order._id)}>
                      Open
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function HoldTable({
  rows,
  busyId,
  onOpen,
  onRelease,
}: {
  rows: any[];
  busyId: string;
  onOpen: (id?: string) => void;
  onRelease: (order: any) => void;
}) {
  if (!rows.length) {
    return (
      <EmptyQueue
        title="No orders are waiting on follow-up."
        body="Held orders stay here until you release them back to confirmation."
      />
    );
  }
  return (
    <div className="store-pp-table-wrap">
      <table className="store-ol-table store-pp-table">
        <thead>
          <tr>
            <th>Order #</th>
            <th>On hold since</th>
            <th>Reason / remarks</th>
            <th>Customer</th>
            <th>Products</th>
            <th>Amount</th>
            <th>City & address</th>
            <th>Payment</th>
            <th>Order date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((order) => {
            const place = cityAddress(order);
            return (
              <tr key={order._id}>
                <td className="store-ol-primary">{orderNumberLabel(order.orderNumber)}</td>
                <td>{formatWhen(order.heldAt)}</td>
                <td>{order.holdReason || "—"}</td>
                <td>
                  <div className="store-ol-primary">{customerName(order)}</div>
                  <div className="store-ol-muted">{customerPhone(order) || "—"}</div>
                </td>
                <td>{itemsSummary(order.items)}</td>
                <td>{moneyRs(order.total)}</td>
                <td>
                  <div className="store-ol-primary">{place.city}</div>
                  <div className="store-ol-muted">{place.line}</div>
                </td>
                <td>{methodLabel(order.paymentMethod)}</td>
                <td>{formatWhen(order.createdAt)}</td>
                <td>
                  <div className="store-pp-actions">
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={busyId === order._id}
                      onClick={() => onRelease(order)}
                    >
                      Release
                    </Button>
                    <Button size="small" onClick={() => onOpen(order._id)}>
                      Open
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
