import {
  StyledTableCell,
  StyledTableCellAction,
  StyledTableRow,
  adminTableSx,
} from "@core/templates/Tables";
import TableLoadingWrapper from "@core/templates/TableLoadingWrapper";
import { useAppDispatch, useAppSelector } from "redux/hooks";
import TableWrapper from "@core/templates/TableWrapper";
import ListPagination from "@core/templates/ListPagination";
import {
  useGetAllProductsQuery,
  useGetAllDraftProductsQuery,
  useRemoveProductMutation,
  useRemoveDraftProductMutation,
  useUpdateProductStatusMutation,
} from "redux/api";
import { productActions } from "redux/slices/product";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import ProductFilters from "./ProductFilters";
import PageShell from "@core/templates/PageShell";
import StatusChip from "@core/templates/PageShell/StatusChip";
import { useEffect, useState, useMemo, useCallback } from "react";
import {
  Button,
  IconButton,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import Can from "@core/api-components/Can";
import { usePermissions } from "hooks/usePermissions";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import { useTranslation } from "react-i18next";
import { englishName } from "utils/localizedData.util";
import Tooltip from "@core/basic-components/Tooltip";
import EditNoteIcon from "@mui/icons-material/EditNote";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import FilterListIcon from "@mui/icons-material/FilterList";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import AddIcon from "@mui/icons-material/Add";
import { MODAL, modalActions } from "redux/slices/modal";
import { draftProductActions } from "redux/slices/draftProduct";
import CatalogToolbar, {
  CatalogMetaPill,
} from "@core/templates/CatalogToolbar";
import "./Product.css";

function statusTone(status?: string): "ok" | "warn" | "danger" | "info" {
  const s = String(status || "").toLowerCase();
  if (s === "active" || s === "approved") return "ok";
  if (s === "pending") return "warn";
  if (s === "inactive" || s === "rejected") return "danger";
  return "info";
}

const TAB_META = [
  { id: 0, label: "Approved" },
  { id: 1, label: "Under review" },
  { id: 2, label: "Draft" },
] as const;

export default function Product() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const classic = useLocation().pathname.startsWith("/catalog-2");
  const [searchParams] = useSearchParams();
  const catalogQuery = searchParams.get("q")?.trim() || "";
  const { canAny } = usePermissions();
  const [activeTab, setActiveTab] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const { t } = useTranslation();
  const { filters, refresh } = useAppSelector((state) => state.product);
  const { filters: draftFilters, refresh: draftRefresh } = useAppSelector(
    (state) => state.draftProduct
  );

  const [removeProduct] = useRemoveProductMutation();
  const [removeDraftProduct] = useRemoveDraftProductMutation();
  const [updateProductStatus] = useUpdateProductStatusMutation();

  const productQueryArgs = useMemo(() => {
    const base = activeTab === 0 ? { ...filters, status: undefined } : filters;
    return { ...base, catalog: classic ? "classic" : "text" } as Record<string, unknown>;
  }, [activeTab, classic, filters]);

  const {
    data: productsData,
    isFetching: productsFetching,
    isLoading: productsLoading,
    refetch: refetchProducts,
  } = useGetAllProductsQuery(productQueryArgs, { skip: activeTab === 2 });

  const {
    data: draftsData,
    isFetching: draftsFetching,
    isLoading: draftsLoading,
    refetch: refetchDrafts,
  } = useGetAllDraftProductsQuery(draftFilters as Record<string, unknown>, {
    skip: activeTab !== 2,
  });

  const products = productsData?.products || [];
  const count = productsData?.totalCount ?? 0;
  const draftProducts = draftsData?.products || [];
  const draftCount = draftsData?.totalCount ?? 0;

  const currentProducts = useMemo(
    () => (activeTab === 2 ? draftProducts : products),
    [activeTab, draftProducts, products]
  );
  const currentLoading =
    activeTab === 2
      ? draftsLoading || (draftsFetching && draftProducts.length === 0)
      : productsLoading || (productsFetching && products.length === 0);
  const currentRefreshLoader =
    activeTab === 2 ? draftsFetching : productsFetching;
  const currentCount = activeTab === 2 ? draftCount : count;
  const currentFilters = activeTab === 2 ? draftFilters : filters;
  const pageSize = Number(currentFilters.page_size) || 25;
  const pageCount = Math.max(1, Math.ceil((currentCount || 0) / pageSize));
  const showDraftTab = canAny(["catalog.edit", "queue.view", "queue.edit"]);

  const columns = useMemo(
    () =>
      classic
        ? [
            { id: "food", label: "Food" },
            { id: "barcode", label: "Barcode" },
            { id: "category", label: "Category" },
            { id: "label", label: "Label" },
            { id: "status", label: "Status" },
            { id: "action", label: "Action" },
          ]
        : [
            { id: "food", label: "Food" },
            { id: "calories", label: "Calories" },
            { id: "serving", label: "Serving" },
            { id: "nutrition", label: "Nutrition" },
            { id: "status", label: "Status" },
            { id: "action", label: "Action" },
          ],
    [classic]
  );

  const openEditor = useCallback(
    (item: any) => {
      navigate(
        activeTab === 2
          ? `/update-draftProduct/${item._id}?isDraft=true`
          : classic
            ? `/update-catalog-2/${item._id}`
            : `/update-product/${item._id}`
      );
    },
    [activeTab, classic, navigate]
  );

  const renderRow = useCallback(
    (item: any) => {
      const thumb = item.image || item.productImages?.[0] || item.image_url;
      const category =
        englishName(item?.HNSSProductCategory) ||
        englishName(item?.levels?.level1_id) ||
        item?.HNSSProductCategory?.code ||
        "—";
      const levelPath = [
        englishName(item?.levels?.level1_id),
        englishName(item?.levels?.level2_id),
      ]
        .filter(Boolean)
        .join(" · ");
      const hasFacts =
        item.hasNutritionFacts ||
        item.nfCount > 0 ||
        (Array.isArray(item.nf) && item.nf.length > 0) ||
        (item.nutrients?.length || 0) +
          (item.vitamins?.length || 0) +
          (item.minerals?.length || 0) >
          0;
      const nutrientCount =
        (item.nutrients?.length || 0) +
        (item.vitamins?.length || 0) +
        (item.minerals?.length || 0);

      return (
        <StyledTableRow
          key={item._id}
          hover
          className="catalog-row"
          onClick={() => openEditor(item)}
          sx={{ cursor: "pointer" }}
        >
          <StyledTableCell>
            <div className="catalog-food">
              {thumb ? (
                <img
                  className="catalog-food__thumb"
                  src={thumb}
                  alt=""
                  loading="lazy"
                />
              ) : (
                <div className="catalog-food__thumb catalog-food__thumb--empty" />
              )}
              <div className="catalog-food__text">
                <div className="catalog-food__name">{item?.productName || item?.name}</div>
                {classic ? (
                  <div className="catalog-food__sub">
                    {[item?.brand, item?.manufacturer, item?.flavour, item?.foodType]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </div>
                ) : (
                  <div className="catalog-food__sub">
                    {[
                      item.calories != null ? `${item.calories} kcal` : null,
                      item.amount != null
                        ? `${item.amount}${item.unit ? ` ${item.unit}` : ""}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </div>
                )}
                {item?.doc_number != null ? (
                  <div className="catalog-food__id">#{item.doc_number}</div>
                ) : null}
              </div>
            </div>
          </StyledTableCell>
          {classic ? (
            <>
              <StyledTableCell>
                <code className="catalog-barcode">{item?.barcode || "—"}</code>
              </StyledTableCell>
              <StyledTableCell>
                <div className="catalog-cat">
                  <strong>{category}</strong>
                  {levelPath ? <span>{levelPath}</span> : null}
                </div>
              </StyledTableCell>
              <StyledTableCell>
                <div className="catalog-chips">
                  <StatusChip
                    label={hasFacts ? "Facts" : "No facts"}
                    tone={hasFacts ? "ok" : "warn"}
                  />
                  <StatusChip
                    label={
                      item.foplCount > 0 ? `FOPL ${item.foplCount}` : "No FOPL"
                    }
                    tone={item.foplCount > 0 ? "info" : "warn"}
                  />
                </div>
              </StyledTableCell>
            </>
          ) : (
            <>
              <StyledTableCell>
                {item.calories != null ? `${item.calories} kcal` : "—"}
              </StyledTableCell>
              <StyledTableCell>
                {item.amount != null
                  ? `${item.amount}${item.unit ? ` ${item.unit}` : ""}`
                  : "—"}
              </StyledTableCell>
              <StyledTableCell>
                <div className="catalog-chips">
                  <StatusChip
                    label={
                      nutrientCount > 0
                        ? `${nutrientCount} lines`
                        : "No nutrition"
                    }
                    tone={nutrientCount > 0 ? "ok" : "warn"}
                  />
                </div>
              </StyledTableCell>
            </>
          )}
          <StyledTableCell>
            <StatusChip
              label={t(item?.status) || item?.status || "—"}
              tone={statusTone(item?.status)}
            />
          </StyledTableCell>
          <StyledTableCellAction
            onClick={(e) => e.stopPropagation()}
          >
            <div className="catalog-row-actions">
              <Can module="catalog" action="edit">
              <Button
                size="small"
                variant="outlined"
                startIcon={<EditNoteIcon fontSize="small" />}
                onClick={() => openEditor(item)}
              >
                Manage
              </Button>
              </Can>
              <ConfirmDeleteButton
                title={t("Delete Product")}
                message={t("Are you sure you want to delete this product?")}
                onConfirm={async () => {
                  if (activeTab === 2) {
                    await removeDraftProduct(item?._id).unwrap();
                  } else {
                    await removeProduct(item?._id).unwrap();
                  }
                }}
              />
              {activeTab === 1 ? (
                <Can module="catalog" action="edit">
                  <Tooltip title={t("Approve")}>
                    <IconButton
                      size="small"
                      color="success"
                      aria-label="Approve food"
                      onClick={() =>
                        dispatch(
                          modalActions.openModal({
                            type: MODAL.CONFIRMATION_FORM,
                            data: {
                              heading: t("Approve Product"),
                              message: t(
                                "Are you sure you want to approve this product?"
                              ),
                              confirmAction: async () => {
                                // Match legacy call body shape used by catalog approve.
                                await updateProductStatus({
                                  id: item._id,
                                  data: "approved" as any,
                                }).unwrap();
                              },
                            },
                            width: "500px",
                          })
                        )
                      }
                    >
                      <CheckCircleOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Can>
              ) : null}
            </div>
          </StyledTableCellAction>
        </StyledTableRow>
      );
    },
    [
      activeTab,
      classic,
      dispatch,
      openEditor,
      t,
      removeDraftProduct,
      removeProduct,
      updateProductStatus,
    ]
  );

  const handleTabChange = useCallback(
    (newTab: number) => {
      setActiveTab(newTab);
      const statusMap = [undefined, "pending", "draft"];

      if (newTab === 2) {
        dispatch(
          draftProductActions.setFilters({
            ...draftFilters,
            page: 1,
            status: statusMap[newTab],
          })
        );
      } else {
        dispatch(
          productActions.setFilters({
            ...filters,
            page: 1,
            status: statusMap[newTab],
          })
        );
      }
    },
    [dispatch, draftFilters, filters]
  );

  const handlePageChange = useCallback(
    (page: number) => {
      if (activeTab === 2) {
        dispatch(draftProductActions.setPage(page));
      } else {
        dispatch(productActions.setPage(page));
      }
    },
    [activeTab, dispatch]
  );

  const handlePageSizeChange = useCallback(
    (nextSize: number) => {
      if (activeTab === 2) {
        dispatch(
          draftProductActions.setFilters({
            ...draftFilters,
            page: 1,
            page_size: nextSize,
          })
        );
      } else {
        dispatch(
          productActions.setFilters({
            ...filters,
            page: 1,
            page_size: nextSize,
          })
        );
      }
    },
    [activeTab, dispatch, draftFilters, filters]
  );

  const refreshList = useCallback(() => {
    if (activeTab === 2) {
      dispatch(draftProductActions.refresh());
      void refetchDrafts();
    } else {
      dispatch(productActions.refresh());
      void refetchProducts();
    }
  }, [activeTab, dispatch, refetchDrafts, refetchProducts]);

  useEffect(() => {
    if (!catalogQuery) return;
    setSearchInput(catalogQuery);
    dispatch(
      productActions.setFilters({
        page: 1,
        page_size: Number(filters.page_size) || 25,
        productName: catalogQuery,
      })
    );
  }, [catalogQuery, dispatch, filters.page_size]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim();
      const current = String(
        (activeTab === 2 ? draftFilters : filters).productName || ""
      ).trim();
      if (next === current) return;
      if (activeTab === 2) {
        dispatch(
          draftProductActions.setFilters({
            ...draftFilters,
            page: 1,
            ...(next ? { productName: next } : { productName: undefined }),
          })
        );
      } else {
        dispatch(
          productActions.setFilters({
            ...filters,
            page: 1,
            ...(next ? { productName: next } : { productName: undefined }),
          })
        );
      }
    }, 300);
    return () => window.clearTimeout(timer);
    // Search only — avoid re-running when page flips.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput, activeTab, dispatch]);

  useEffect(() => {
    if (refresh > 0 && activeTab !== 2) void refetchProducts();
  }, [refresh, activeTab, refetchProducts]);

  useEffect(() => {
    if (draftRefresh > 0 && activeTab === 2) void refetchDrafts();
  }, [draftRefresh, activeTab, refetchDrafts]);

  useEffect(() => {
    return () => {
      dispatch(productActions.resetFilters());
      dispatch(draftProductActions.resetFilters());
      dispatch(productActions.resetPage());
    };
  }, [dispatch]);

  const emptyMessage =
    activeTab === 1
      ? "Nothing in review — pending submissions will land here."
      : activeTab === 2
        ? "No drafts yet — save one from Add food to continue later."
        : searchInput.trim()
          ? "No foods match your search."
          : t("No Products Data currently available");

  const statusChip =
    activeTab === 0 ? "approved" : activeTab === 1 ? "pending" : "draft";

  return (
    <PageShell
      kicker="Foods"
      title={classic ? "Catalog 2" : "Catalog"}
      subtitle="Search and filter the list. Add food opens a separate page."
      actions={
        <Can module="catalog" action="create">
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate(classic ? "/add-catalog-2" : "/add-product")}
        >
          Add food
        </Button>
        </Can>
      }
    >
      <CatalogToolbar
        hint="Search by name, or filter by status. Open Food Facts barcodes show here too."
        search={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search foods… (⌘K)"
        searchAriaLabel="Search foods"
        meta={
          <>
            <CatalogMetaPill>{currentCount} total</CatalogMetaPill>
            <CatalogMetaPill>{currentProducts?.length || 0} showing</CatalogMetaPill>
          </>
        }
        actions={
          <>
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshRoundedIcon />}
              disabled={!!currentRefreshLoader}
              onClick={refreshList}
            >
              Refresh
            </Button>
            <Button
              size="small"
              variant={showFilters ? "contained" : "outlined"}
              startIcon={<FilterListIcon />}
              onClick={() => setShowFilters((v) => !v)}
            >
              {showFilters ? "Hide filters" : "Filters"}
            </Button>
          </>
        }
        chips={[
          { id: "approved", label: t("Approved") || "Approved" },
          { id: "pending", label: t("Under review") || "Under review" },
          ...(showDraftTab
            ? [{ id: "draft", label: t("Draft") || "Draft" }]
            : []),
        ]}
        activeChip={statusChip}
        onChipChange={(id) =>
          handleTabChange(id === "pending" ? 1 : id === "draft" ? 2 : 0)
        }
      />

      {showFilters ? (
        <div className="catalog-page__filters-panel" style={{ marginBottom: 12 }}>
          <ProductFilters
            count={currentCount}
            productActions={
              activeTab === 2 ? draftProductActions : productActions
            }
            refreshLoader={currentRefreshLoader}
            filters={currentFilters}
            activeTab={activeTab}
          />
        </div>
      ) : null}

      <TableWrapper
        refreshing={
          currentRefreshLoader ||
          (currentLoading && (currentProducts?.length ?? 0) > 0)
        }
      >
        <TableContainer
          sx={{ width: "100%", maxHeight: "calc(100vh - 240px)", overflow: "auto" }}
        >
          <Table
            aria-label="Catalog foods"
            stickyHeader
            sx={{ ...adminTableSx, minWidth: 960 }}
          >
            {currentLoading && (currentProducts?.length ?? 0) === 0 ? null : (
              <TableHead>
                <TableRow>
                  {columns.map((column) =>
                    column.id === "action" ? (
                      <StyledTableCellAction key={column.id}>
                        {column.label}
                      </StyledTableCellAction>
                    ) : (
                      <StyledTableCell key={column.id}>
                        {column.label}
                      </StyledTableCell>
                    )
                  )}
                </TableRow>
              </TableHead>
            )}
            <TableLoadingWrapper
              coloumns={columns.length}
              loading={currentLoading}
              length={currentProducts?.length}
              message={emptyMessage}
            >
              <TableBody>
                {currentProducts?.map((item) => renderRow(item))}
              </TableBody>
            </TableLoadingWrapper>
          </Table>
        </TableContainer>
        <ListPagination
          count={currentCount}
          page={Math.min(Number(currentFilters.page) || 1, pageCount)}
          pageSize={pageSize}
          disabled={currentRefreshLoader}
          label={currentCount === 1 ? "food" : "foods"}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </TableWrapper>
    </PageShell>
  );
}
