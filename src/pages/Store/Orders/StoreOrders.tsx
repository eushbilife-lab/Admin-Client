import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  IconButton,
  Menu,
  MenuItem,
  Pagination,
  Stack,
  Tooltip,
} from "@mui/material";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import PageShell from "@core/templates/PageShell";
import StatusChip from "@core/templates/PageShell/StatusChip";
import TableWrapper from "@core/templates/TableWrapper";
import { useAppDispatch, useAppSelector } from "redux/hooks";
import { storeOrderApi } from "redux/api/storeOrder/storeOrderApi";
import { storeOrderActions } from "redux/slices/storeOrder";
import storeOrderService from "services/storeOrder.service";
import storePaymentService from "services/storePayment.service";
import ToasterService from "utils/toaster.util";
import { downloadOrdersCsv } from "./ordersCsv";
import { PREPROCESS_QUEUES, queueCounts } from "./preprocessingUi";
import {
  NEXT_STATUS,
  ORDER_TABS,
  PAYMENT_FILTERS,
  channelStatusLabel,
  copyText,
  courierStatusLabel,
  formatWhen,
  itemsSummary,
  lineQty,
  methodLabel,
  moneyRs,
  orderNumberLabel,
  paymentTone,
  statusLabel,
  statusTone,
} from "./orderUi";
import "../Store.css";

function rowView(row: any) {
  const addr = row.shippingAddress || {};
  const name = addr.fullName || row.customer?.name || "Customer";
  const phone = addr.phone || row.customer?.phone || "";
  const city = [addr.city, addr.state].filter(Boolean).join(", ");
  return {
    name,
    phone,
    city,
    qty: lineQty(row.items),
    items: itemsSummary(row.items),
  };
}

export default function StoreOrders() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { orders, loading, refresh, filters, count } = useAppSelector(
    (state) => state.storeOrder
  );
  const [status, setStatus] = useState("all");
  const [payment, setPayment] = useState("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [tabCounts, setTabCounts] = useState<Record<string, number>>({});
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuOrder, setMenuOrder] = useState<any>(null);
  const [exporting, setExporting] = useState(false);
  const [ppCounts, setPpCounts] = useState<Record<string, number>>({});

  const pageSize = Number(filters.page_size) || 50;
  const pageCount = Math.max(1, Math.ceil((count || 0) / pageSize));

  const loadCounts = useCallback(async () => {
    try {
      const counts = await storeOrderService.getStatusCounts(query, payment);
      setTabCounts(counts);
    } catch {
      /* ignore count errors — table still works */
    }
  }, [query, payment]);

  const loadPreprocess = useCallback(async () => {
    try {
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
      const payments: any[] = [];
      let payPage = 1;
      let payTotal = Infinity;
      while (payments.length < payTotal) {
        const [success] = await storePaymentService.getAll({
          page: payPage,
          page_size: 50,
          status: "all",
          method: "all",
        });
        const data = (success as any)?.data?.data || {};
        const batch = data.payments || [];
        payments.push(...batch);
        payTotal = Number(data.pagination?.total ?? data.count ?? 0) || 0;
        if (!batch.length) break;
        payPage += 1;
      }
      setPpCounts(queueCounts(rows, payments));
    } catch {
      /* queue cards still open the desk */
    }
  }, [dispatch]);

  useEffect(() => {
    const payload: Record<string, unknown> = {
      page: filters.page || 1,
      page_size: pageSize,
      isDelete: false,
    };
    if (status !== "all") payload.status = status;
    if (payment !== "all") payload.paymentStatus = payment;
    if (query.trim()) payload.search = query.trim();
    storeOrderService.getAll(payload, dispatch);
    const timer = window.setInterval(() => {
      void storeOrderService.getAll(payload, dispatch, true);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [dispatch, refresh, filters.page, pageSize, status, payment, query]);

  useEffect(() => {
    loadCounts();
    void loadPreprocess();
  }, [loadCounts, loadPreprocess, refresh]);

  const items = useMemo(() => orders || [], [orders]);

  const kpi = useMemo(() => {
    const total = tabCounts.all ?? count ?? 0;
    const orderValue = items.reduce(
      (sum, row: any) => sum + (Number(row.total) || 0),
      0
    );
    const prepaid = items.filter(
      (row: any) => String(row.paymentMethod || "cod").toLowerCase() !== "cod"
    ).length;
    const cod = items.filter(
      (row: any) => String(row.paymentMethod || "cod").toLowerCase() === "cod"
    ).length;
    return {
      total,
      orderValue,
      prepaid,
      cod,
      pendingConfirm: tabCounts.placed || 0,
      pendingShip: tabCounts.processing || 0,
      delivered: tabCounts.delivered || 0,
      cancelled: tabCounts.cancelled || 0,
    };
  }, [tabCounts, count, items]);

  const openDetail = (id: string) => navigate(`/store/orders/${id}`);

  const runSearch = () => {
    dispatch(storeOrderActions.resetPage());
    setQuery(search);
  };

  const changeStatusTab = (key: string) => {
    dispatch(storeOrderActions.resetPage());
    setStatus(key);
  };

  const changePayment = (key: string) => {
    dispatch(storeOrderActions.resetPage());
    setPayment(key);
  };

  const closeMenu = () => {
    setMenuAnchor(null);
    setMenuOrder(null);
  };

  const quickUpdate = async (patch: Record<string, string>) => {
    if (!menuOrder?._id) return;
    const [, error] = await storeOrderService.update(
      menuOrder._id,
      patch,
      dispatch
    );
    closeMenu();
    if (error) ToasterService.showError("Update failed");
    else {
      ToasterService.showSuccess("Order updated");
      loadCounts();
    }
  };

  const copyOrder = async (orderNumber?: string) => {
    const ok = await copyText(orderNumberLabel(orderNumber));
    if (ok) ToasterService.showSuccess("Order # copied");
  };

  const downloadCsv = async () => {
    setExporting(true);
    try {
      const pageSize = 50;
      const rows: any[] = [];
      let page = 1;
      let total = Infinity;
      while (rows.length < total) {
        const payload: Record<string, unknown> = {
          page,
          page_size: pageSize,
          isDelete: false,
        };
        if (status !== "all") payload.status = status;
        if (payment !== "all") payload.paymentStatus = payment;
        if (query.trim()) payload.search = query.trim();
        const result = await dispatch(
          storeOrderApi.endpoints.getAllStoreOrders.initiate(payload, {
            forceRefetch: true,
          })
        ).unwrap();
        const batch = result.orders || [];
        rows.push(...batch);
        total = Number(result.count) || 0;
        if (!batch.length) break;
        page += 1;
      }
      if (!rows.length) {
        ToasterService.showError("No orders to export");
        return;
      }
      const stamp = new Date().toISOString().slice(0, 10);
      downloadOrdersCsv(rows, `eushbi-orders-${stamp}.csv`);
      ToasterService.showSuccess(
        `Downloaded ${rows.length} order${rows.length === 1 ? "" : "s"}`
      );
    } catch {
      ToasterService.showError("Could not download orders CSV");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="store-orders-page">
      <PageShell
        kicker="Store"
        title="Orders"
        subtitle="Confirm, ship, and settle every store order from one desk."
        actions={
          <>
            <Button
              variant="outlined"
              startIcon={<DownloadRoundedIcon />}
              disabled={exporting}
              onClick={() => void downloadCsv()}
            >
              {exporting ? "Preparing…" : "Download CSV"}
            </Button>
            <Tooltip title="Refresh">
              <IconButton
                onClick={() => {
                  dispatch(storeOrderActions.refresh());
                  loadCounts();
                  void loadPreprocess();
                }}
                aria-label="Refresh orders"
              >
                <RefreshRoundedIcon />
              </IconButton>
            </Tooltip>
          </>
        }
      >
        <div className="store-ol-kpis">
          <article>
            <span>Orders</span>
            <strong>{kpi.total}</strong>
          </article>
          <article>
            <span>Page value</span>
            <strong>{moneyRs(kpi.orderValue)}</strong>
          </article>
          <article>
            <span>Prepaid / COD</span>
            <strong>
              {kpi.prepaid} / {kpi.cod}
            </strong>
          </article>
          <article className="is-warn">
            <span>To confirm</span>
            <strong>{kpi.pendingConfirm}</strong>
          </article>
          <article className="is-info">
            <span>To ship</span>
            <strong>{kpi.pendingShip}</strong>
          </article>
          <article className="is-ok">
            <span>Delivered</span>
            <strong>{kpi.delivered}</strong>
          </article>
          <article className="is-danger">
            <span>Cancelled</span>
            <strong>{kpi.cancelled}</strong>
          </article>
        </div>

        <section className="store-pp-section" aria-label="Pre-processing">
          <div className="store-pp-section__head">
            <h2>Pre-processing</h2>
            <p>Same queues as Novus, counted from these store orders.</p>
          </div>
          <div className="store-pp-queues">
            {PREPROCESS_QUEUES.map((item) => (
              <button
                key={item.key}
                type="button"
                className="store-pp-queue"
                onClick={() => navigate(`/store/preprocessing?queue=${item.key}`)}
              >
                <span>{item.label}</span>
                <strong>{ppCounts[item.key] ?? "—"}</strong>
                <em>{item.hint}</em>
              </button>
            ))}
          </div>
        </section>

        <div className="store-order-tabs" role="tablist" aria-label="Order status">
          {ORDER_TABS.map((tab) => {
            const active = status === tab.key;
            const n = tabCounts[tab.key];
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={`store-order-tab${active ? " is-active" : ""}`}
                onClick={() => changeStatusTab(tab.key)}
              >
                <span>{tab.label}</span>
                {typeof n === "number" ? (
                  <em className="store-order-tab__count">{n}</em>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="store-toolbar store-toolbar--orders">
          <input
            className="store-search"
            placeholder="Search order #, customer, phone, email, city, product…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") runSearch();
            }}
          />
          <Button variant="outlined" onClick={runSearch}>
            Search
          </Button>
          <div className="store-payment-filters" role="group" aria-label="Payment">
            {PAYMENT_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`store-payment-filter${payment === f.key ? " is-active" : ""}`}
                onClick={() => changePayment(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <TableWrapper refreshing={loading && items.length > 0}>
          <div className="store-ol-board">
            {loading && items.length === 0 ? (
              <p className="store-empty">Loading orders…</p>
            ) : items.length === 0 ? (
              <p className="store-empty">
                No orders yet. Place one from the store or Swagger.
              </p>
            ) : (
              <>
                <div className="store-ol-table-wrap">
                  <table className="store-ol-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th>Total</th>
                        <th> </th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((row: any) => {
                        const view = rowView(row);
                        return (
                          <tr
                            key={row._id}
                            onClick={() => openDetail(row._id)}
                          >
                            <td>
                              <div className="store-ol-order">
                                <strong>{orderNumberLabel(row.orderNumber)}</strong>
                                <Tooltip title="Copy order number">
                                  <IconButton
                                    size="small"
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      await copyOrder(row.orderNumber);
                                    }}
                                  >
                                    <ContentCopyRoundedIcon fontSize="inherit" />
                                  </IconButton>
                                </Tooltip>
                              </div>
                              <div className="store-ol-muted">
                                {formatWhen(row.createdAt)}
                              </div>
                            </td>
                            <td>
                              <div className="store-ol-primary">{view.name}</div>
                              <div className="store-ol-muted">
                                {[view.phone, view.city].filter(Boolean).join(" · ") ||
                                  "—"}
                              </div>
                            </td>
                            <td>
                              <div className="store-ol-primary">{view.items}</div>
                              <div className="store-ol-muted">
                                {view.qty || 0} item{view.qty === 1 ? "" : "s"}
                              </div>
                            </td>
                            <td>
                              <div className="store-ol-stack">
                                <StatusChip
                                  tone={paymentTone(row.paymentStatus)}
                                  label={channelStatusLabel(row)}
                                />
                                <span className="store-ol-muted">
                                  {methodLabel(row.paymentMethod)}
                                </span>
                              </div>
                            </td>
                            <td>
                              <div className="store-ol-stack">
                                <StatusChip
                                  tone={statusTone(row.status)}
                                  label={statusLabel(row.status)}
                                />
                                <span className="store-ol-muted">
                                  {courierStatusLabel(row)}
                                </span>
                              </div>
                            </td>
                            <td>
                              <span className="store-money store-money--total">
                                {moneyRs(row.total)}
                              </span>
                            </td>
                            <td
                              className="store-ol-actions"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => openDetail(row._id)}
                              >
                                Open
                              </Button>
                              <IconButton
                                size="small"
                                aria-label="Quick actions"
                                onClick={(e) => {
                                  setMenuAnchor(e.currentTarget);
                                  setMenuOrder(row);
                                }}
                              >
                                <MoreVertRoundedIcon fontSize="small" />
                              </IconButton>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="store-orders-cards">
                  {items.map((row: any) => {
                    const view = rowView(row);
                    return (
                      <article
                        key={row._id}
                        className="store-orders-card"
                        onClick={() => openDetail(row._id)}
                      >
                        <header className="store-orders-card__top">
                          <div className="store-ol-order">
                            <strong>{orderNumberLabel(row.orderNumber)}</strong>
                            <Tooltip title="Copy order number">
                              <IconButton
                                size="small"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  await copyOrder(row.orderNumber);
                                }}
                              >
                                <ContentCopyRoundedIcon fontSize="inherit" />
                              </IconButton>
                            </Tooltip>
                          </div>
                          <span className="store-money store-money--total">
                            {moneyRs(row.total)}
                          </span>
                        </header>
                        <p className="store-orders-card__who">
                          {view.name}
                          {view.phone ? ` · ${view.phone}` : ""}
                        </p>
                        <p className="store-orders-card__product">
                          {view.items}
                          {view.city ? ` · ${view.city}` : ""}
                        </p>
                        <div className="store-orders-card__chips">
                          <StatusChip
                            tone={statusTone(row.status)}
                            label={statusLabel(row.status)}
                          />
                          <StatusChip
                            tone={paymentTone(row.paymentStatus)}
                            label={channelStatusLabel(row)}
                          />
                          <span className="store-ol-muted">
                            {methodLabel(row.paymentMethod)}
                          </span>
                        </div>
                        <footer
                          className="store-orders-card__foot"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="store-ol-muted">
                            {formatWhen(row.createdAt)}
                          </span>
                          <Stack direction="row" spacing={0.5} alignItems="center">
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => openDetail(row._id)}
                            >
                              Open
                            </Button>
                            <IconButton
                              size="small"
                              aria-label="Quick actions"
                              onClick={(e) => {
                                setMenuAnchor(e.currentTarget);
                                setMenuOrder(row);
                              }}
                            >
                              <MoreVertRoundedIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                        </footer>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </TableWrapper>

        {count > pageSize ? (
          <Stack className="store-orders-pager" alignItems="flex-end" sx={{ mt: 2 }}>
            <Pagination
              color="primary"
              count={pageCount}
              page={filters.page || 1}
              onChange={(_, page) => dispatch(storeOrderActions.setPage(page))}
            />
          </Stack>
        ) : null}

        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={closeMenu}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
        >
          <MenuItem
            onClick={() => {
              if (menuOrder?._id) openDetail(menuOrder._id);
              closeMenu();
            }}
          >
            Open details
          </MenuItem>
          {menuOrder && NEXT_STATUS[menuOrder.status] ? (
            <MenuItem
              onClick={() =>
                quickUpdate({ status: NEXT_STATUS[menuOrder.status]! })
              }
            >
              Advance to {NEXT_STATUS[menuOrder.status]}
            </MenuItem>
          ) : null}
          {menuOrder?.paymentStatus !== "paid" ? (
            <MenuItem onClick={() => quickUpdate({ paymentStatus: "paid" })}>
              Mark paid
            </MenuItem>
          ) : (
            <MenuItem onClick={() => quickUpdate({ paymentStatus: "unpaid" })}>
              Mark unpaid
            </MenuItem>
          )}
          {menuOrder &&
          menuOrder.status !== "cancelled" &&
          menuOrder.status !== "delivered" ? (
            <MenuItem
              onClick={async () => {
                if (!menuOrder?._id) return;
                const reason = window.prompt("Cancel reason (optional)") || "";
                const [, error] = await storeOrderService.cancel(
                  menuOrder._id,
                  reason,
                  dispatch
                );
                closeMenu();
                if (error) ToasterService.showError("Cancel failed");
                else {
                  ToasterService.showSuccess("Order cancelled");
                  loadCounts();
                }
              }}
            >
              Cancel order
            </MenuItem>
          ) : null}
        </Menu>
      </PageShell>
    </div>
  );
}
