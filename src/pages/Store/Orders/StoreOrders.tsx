import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  IconButton,
  Menu,
  MenuItem,
  Pagination,
  Stack,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from "@mui/material";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import PageShell from "@core/templates/PageShell";
import StatusChip from "@core/templates/PageShell/StatusChip";
import TableLoadingWrapper from "@core/templates/TableLoadingWrapper";
import TableWrapper from "@core/templates/TableWrapper";
import {
  StyledTableCell,
  StyledTableCellAction,
  StyledTableRow,
  adminTableSx,
} from "@core/templates/Tables";
import { useAppDispatch, useAppSelector } from "redux/hooks";
import { storeOrderActions } from "redux/slices/storeOrder";
import storeOrderService from "services/storeOrder.service";
import ToasterService from "utils/toaster.util";
import {
  NEXT_STATUS,
  ORDER_TABS,
  PAYMENT_FILTERS,
  channelStatusLabel,
  copyText,
  courierStatusLabel,
  erpStatusLabel,
  formatWhen,
  lineQty,
  methodLabel,
  moneyRs,
  orderNumberLabel,
  paymentTone,
  primaryLine,
  sourceOrderId,
  statusLabel,
  statusTone,
} from "./orderUi";
import "../Store.css";

const TABLE_COLS = 26;

function dash(value: unknown) {
  const s = String(value ?? "").trim();
  return s ? s : "—";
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
  }, [dispatch, refresh, filters.page, pageSize, status, payment, query]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts, refresh]);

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

  return (
    <PageShell
      kicker="Store"
      title="Orders"
      subtitle="Every order from the store channel, with customer, products, money and status side by side — same fields as Novus / Shopify-shaped orders."
      actions={
        <Tooltip title="Refresh">
          <IconButton
            onClick={() => {
              dispatch(storeOrderActions.refresh());
              loadCounts();
            }}
            aria-label="Refresh orders"
          >
            <RefreshRoundedIcon />
          </IconButton>
        </Tooltip>
      }
    >
      <div className="store-order-kpis store-order-kpis--novus">
        <article className="store-order-kpi">
          <span>Total Orders</span>
          <strong>{kpi.total}</strong>
        </article>
        <article className="store-order-kpi">
          <span>Total Order Value</span>
          <strong>{moneyRs(kpi.orderValue)}</strong>
        </article>
        <article className="store-order-kpi">
          <span>PrePaid</span>
          <strong>{kpi.prepaid}</strong>
        </article>
        <article className="store-order-kpi is-ok">
          <span>COD</span>
          <strong>{kpi.cod}</strong>
        </article>
        <article className="store-order-kpi is-warn">
          <span>Pending Confirmation</span>
          <strong>{kpi.pendingConfirm}</strong>
        </article>
        <article className="store-order-kpi is-info">
          <span>Pending Shipment</span>
          <strong>{kpi.pendingShip}</strong>
        </article>
        <article className="store-order-kpi is-ok">
          <span>Delivered</span>
          <strong>{kpi.delivered}</strong>
        </article>
        <article className="store-order-kpi is-danger">
          <span>Cancelled</span>
          <strong>{kpi.cancelled}</strong>
        </article>
      </div>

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
          placeholder="Search by order #, customer, phone, email, address, product, city…"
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
        <TableContainer sx={{ maxHeight: "68vh", overflowX: "auto" }}>
          <Table aria-label="store orders" sx={adminTableSx} stickyHeader>
            <TableLoadingWrapper
              coloumns={TABLE_COLS}
              loading={loading && items.length === 0}
              length={items.length}
              message="No orders yet. Place one from the store or Swagger."
            >
              <TableHead>
                <TableRow>
                  <StyledTableCell>Order #</StyledTableCell>
                  <StyledTableCell>Date</StyledTableCell>
                  <StyledTableCell>Source Order ID</StyledTableCell>
                  <StyledTableCell>Customer</StyledTableCell>
                  <StyledTableCell>Phone</StyledTableCell>
                  <StyledTableCell>Email</StyledTableCell>
                  <StyledTableCell>Address 1</StyledTableCell>
                  <StyledTableCell>Address 2</StyledTableCell>
                  <StyledTableCell>City</StyledTableCell>
                  <StyledTableCell>Province</StyledTableCell>
                  <StyledTableCell>ZIP</StyledTableCell>
                  <StyledTableCell>Product</StyledTableCell>
                  <StyledTableCell>Qty</StyledTableCell>
                  <StyledTableCell>Unit Price</StyledTableCell>
                  <StyledTableCell>Discount</StyledTableCell>
                  <StyledTableCell>Subtotal</StyledTableCell>
                  <StyledTableCell>Total Disc.</StyledTableCell>
                  <StyledTableCell>Shipping</StyledTableCell>
                  <StyledTableCell>Tax</StyledTableCell>
                  <StyledTableCell>Net Total</StyledTableCell>
                  <StyledTableCell>Method</StyledTableCell>
                  <StyledTableCell>Status</StyledTableCell>
                  <StyledTableCell>Channel Status</StyledTableCell>
                  <StyledTableCell>Courier Status</StyledTableCell>
                  <StyledTableCell>ERP Status</StyledTableCell>
                  <StyledTableCellAction>Action</StyledTableCellAction>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((row: any) => {
                  const addr = row.shippingAddress || {};
                  // Order shipping snapshot wins (Novus desk edits land here)
                  const name =
                    addr.fullName || row.customer?.name || "Customer";
                  const phone = addr.phone || row.customer?.phone || "";
                  const email = row.contactEmail || row.customer?.email || "";
                  const line = primaryLine(row.items);
                  const qty = lineQty(row.items);
                  const multi = (row.items || []).length > 1;
                  const lineDiscount = Number(line?.discount) || 0;
                  const productLabel = line
                    ? multi
                      ? `${line.name} +${(row.items || []).length - 1}`
                      : line.name
                    : "—";
                  const sourceId = sourceOrderId(row);
                  return (
                    <StyledTableRow
                      key={row._id}
                      hover
                      sx={{ cursor: "pointer" }}
                      onClick={() => openDetail(row._id)}
                    >
                      <StyledTableCell>
                        <div className="store-order-id-cell">
                          <strong>{orderNumberLabel(row.orderNumber)}</strong>
                          <Tooltip title="Copy order number">
                            <IconButton
                              size="small"
                              onClick={async (e) => {
                                e.stopPropagation();
                                const ok = await copyText(
                                  orderNumberLabel(row.orderNumber)
                                );
                                if (ok)
                                  ToasterService.showSuccess("Order # copied");
                              }}
                            >
                              <ContentCopyRoundedIcon fontSize="inherit" />
                            </IconButton>
                          </Tooltip>
                        </div>
                      </StyledTableCell>
                      <StyledTableCell>
                        <div className="store-table-nowrap">
                          {formatWhen(row.createdAt)}
                        </div>
                      </StyledTableCell>
                      <StyledTableCell>
                        <div
                          className="store-table-muted store-table-mono"
                          title={sourceId}
                        >
                          {sourceId.length > 18
                            ? `${sourceId.slice(0, 18)}…`
                            : sourceId}
                        </div>
                      </StyledTableCell>
                      <StyledTableCell>
                        <div className="store-table-primary">{name}</div>
                      </StyledTableCell>
                      <StyledTableCell>{dash(phone)}</StyledTableCell>
                      <StyledTableCell>
                        <div className="store-table-clamp" title={email}>
                          {dash(email)}
                        </div>
                      </StyledTableCell>
                      <StyledTableCell>
                        <div className="store-table-clamp" title={addr.line1}>
                          {dash(addr.line1)}
                        </div>
                      </StyledTableCell>
                      <StyledTableCell>{dash(addr.line2)}</StyledTableCell>
                      <StyledTableCell>{dash(addr.city)}</StyledTableCell>
                      <StyledTableCell>{dash(addr.state)}</StyledTableCell>
                      <StyledTableCell>{dash(addr.postalCode)}</StyledTableCell>
                      <StyledTableCell>
                        <div className="store-table-primary">{productLabel}</div>
                        {line?.variantLabel ? (
                          <div className="store-table-muted">
                            {line.variantLabel}
                          </div>
                        ) : null}
                      </StyledTableCell>
                      <StyledTableCell>{qty || "—"}</StyledTableCell>
                      <StyledTableCell>
                        <span className="store-money">
                          {multi
                            ? "—"
                            : line
                              ? moneyRs(line.unitPrice)
                              : "—"}
                        </span>
                      </StyledTableCell>
                      <StyledTableCell>
                        {multi || !lineDiscount
                          ? "—"
                          : moneyRs(lineDiscount)}
                      </StyledTableCell>
                      <StyledTableCell>
                        <span className="store-money">
                          {moneyRs(row.subtotal)}
                        </span>
                      </StyledTableCell>
                      <StyledTableCell>
                        {moneyRs(row.discount)}
                      </StyledTableCell>
                      <StyledTableCell>{moneyRs(row.shipping)}</StyledTableCell>
                      <StyledTableCell>{moneyRs(0)}</StyledTableCell>
                      <StyledTableCell>
                        <span className="store-money store-money--total">
                          {moneyRs(row.total)}
                        </span>
                      </StyledTableCell>
                      <StyledTableCell>
                        {methodLabel(row.paymentMethod)}
                      </StyledTableCell>
                      <StyledTableCell onClick={(e) => e.stopPropagation()}>
                        <StatusChip
                          tone={statusTone(row.status)}
                          label={statusLabel(row.status)}
                        />
                      </StyledTableCell>
                      <StyledTableCell onClick={(e) => e.stopPropagation()}>
                        <StatusChip
                          tone={paymentTone(row.paymentStatus)}
                          label={channelStatusLabel(row)}
                        />
                      </StyledTableCell>
                      <StyledTableCell>
                        {courierStatusLabel(row)}
                      </StyledTableCell>
                      <StyledTableCell>
                        <span
                          className={
                            erpStatusLabel(row) === "—"
                              ? "store-table-muted"
                              : undefined
                          }
                          title={
                            row.novusSyncedAt
                              ? `Last Novus sync ${row.novusSyncedAt}`
                              : "Waiting for Novus write-back"
                          }
                        >
                          {erpStatusLabel(row)}
                        </span>
                      </StyledTableCell>
                      <StyledTableCellAction
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => openDetail(row._id)}
                          >
                            Manage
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
                      </StyledTableCellAction>
                    </StyledTableRow>
                  );
                })}
              </TableBody>
            </TableLoadingWrapper>
          </Table>
        </TableContainer>
      </TableWrapper>

      {count > pageSize ? (
        <Stack alignItems="flex-end" sx={{ mt: 2 }}>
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
  );
}
