import {
  StyledTableCell,
  StyledTableCellAction,
  StyledTableRow,
  adminTableSx,
} from "@core/templates/Tables";
import TableLoadingWrapper from "@core/templates/TableLoadingWrapper";
import { useAppDispatch, useAppSelector } from "redux/hooks";
import { MODAL, modalActions } from "redux/slices/modal";
import TableWrapper from "@core/templates/TableWrapper";
import Button from "@core/basic-components/Button";
import Can from "@core/api-components/Can";
import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Pagination,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import allergyService from "services/allergy.service";
import { allergyActions } from "redux/slices/allergies";
import { useTranslation } from "react-i18next";
import { localizedData } from "utils/localizedData.util";
import StatusChip from "@core/templates/PageShell/StatusChip";
import CatalogToolbar, {
  CatalogMetaPill,
} from "@core/templates/CatalogToolbar";
import {
  countByStatus,
  sortByName,
  type NameSort,
  type StatusFilter,
} from "@core/templates/CatalogToolbar/catalogList.util";
import useListQueryParams from "hooks/useListQueryParams";

export default function MajorAllergy() {
  const dispatch = useAppDispatch();
  const { t } = useTranslation();
  const { count, allergies, loading, refresh, refreshLoader } =
    useAppSelector((state) => state.allergy);

  const listQuery = useListQueryParams();
  const [sort, setSort] = useState<NameSort>("az");

  useEffect(() => {
    allergyService.getAllMajor(listQuery.filters, dispatch);
  }, [dispatch, refresh, listQuery.filters]);

  useEffect(() => {
    return () => {
      dispatch(allergyActions.resetPage());
    };
  }, [dispatch]);

  const rowName = (item: any) =>
    String(
      localizedData({ en: item?.en?.name, ar: item?.ar?.name }) || ""
    );

  const statusCounts = useMemo(
    () => countByStatus(allergies || []),
    [allergies]
  );

  const visible = useMemo(
    () => sortByName(allergies || [], rowName, sort),
    [allergies, sort]
  );

  return (
    <>
      <CatalogToolbar
        hint="Peanuts, milk, eggs, and the other allergies shown to members."
        search={listQuery.searchInput}
        onSearchChange={listQuery.setSearch}
        searchPlaceholder="Search allergy… (⌘K)"
        searchAriaLabel="Search allergies"
        sort={sort}
        onSortChange={(v) => setSort(v as NameSort)}
        sortOptions={[
          { value: "az", label: "Sort A–Z" },
          { value: "za", label: "Sort Z–A" },
        ]}
        meta={
          <>
            <CatalogMetaPill>{count} total</CatalogMetaPill>
            <CatalogMetaPill>{visible.length} showing</CatalogMetaPill>
          </>
        }
        chips={[
          { id: "all", label: "All" },
          { id: "active", label: "Active", count: statusCounts.active },
          { id: "inactive", label: "Inactive", count: statusCounts.inactive },
        ]}
        activeChip={(listQuery.status as StatusFilter) || "all"}
        onChipChange={(id) => listQuery.setStatus(id)}
        actions={
          <Can module="safety" action="create">
          <Button
            variant="contained"
            onClick={() =>
              dispatch(
                modalActions.openModal({
                  type: MODAL.ADD_MAJOR_ALLERGY,
                  data: {},
                  width: "500px",
                })
              )
            }
          >
            {t("Add allergy")}
          </Button>
          </Can>
        }
      />
      <TableWrapper
        refreshing={refreshLoader}
      >
        <TableContainer>
          <Table aria-label="Allergies" sx={adminTableSx}>
            <TableLoadingWrapper
              coloumns={4}
              loading={loading}
              length={visible.length}
              message={
                listQuery.debouncedSearch || listQuery.status !== "all"
                  ? "No allergies match your search or filters."
                  : t("No allergy currently available")
              }
            >
              <TableHead>
                <TableRow>
                  <StyledTableCell>{t("Image")}</StyledTableCell>
                  <StyledTableCell>{t("Name")}</StyledTableCell>
                  <StyledTableCell>{t("Status")}</StyledTableCell>
                  <StyledTableCellAction>{t("Action")}</StyledTableCellAction>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((item: any) => (
                  <StyledTableRow key={item?._id}>
                    <StyledTableCell>
                      {String(item?.imageUrl || "").trim() ? (
                        <Box
                          component="img"
                          src={item.imageUrl}
                          alt=""
                          sx={{
                            width: 40,
                            height: 40,
                            borderRadius: 1,
                            objectFit: "cover",
                            display: "block",
                            bgcolor: "var(--surface-muted, #f3f4f6)",
                          }}
                        />
                      ) : (
                        <Typography
                          variant="caption"
                          sx={{ color: "var(--text-tertiary)" }}
                        >
                          —
                        </Typography>
                      )}
                    </StyledTableCell>
                    <StyledTableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {rowName(item)}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: "var(--text-secondary)" }}
                      >
                        {localizedData({
                          en: item?.subCategoryID?.en?.name,
                          ar: item?.subCategoryID?.ar?.name,
                        })}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell>
                      <StatusChip
                        label={item?.status || "inactive"}
                        tone={item?.status === "active" ? "ok" : "warn"}
                      />
                    </StyledTableCell>
                    <StyledTableCellAction>
                      <Can module="safety" action="edit">
                      <Button
                        variant="text"
                        size="small"
                        onClick={() =>
                          dispatch(
                            modalActions.openModal({
                              type: MODAL.ADD_MAJOR_ALLERGY,
                              data: { id: item?._id, data: item },
                              width: "500px",
                            })
                          )
                        }
                      >
                        {t("Edit")}
                      </Button>
                      </Can>
                    </StyledTableCellAction>
                  </StyledTableRow>
                ))}
              </TableBody>
            </TableLoadingWrapper>
          </Table>
        </TableContainer>

        <div className="pagination-list-bottom">
          <p>
            {count > 0 && `${count} ${count > 1 ? t("Counts") : t("Count")}`}
          </p>
          {count > 0 && (
            <Pagination
              variant="outlined"
              color="primary"
              page={listQuery.page}
              disabled={refreshLoader}
              count={Math.max(1, Math.ceil(count / listQuery.limit))}
              onChange={(_e, page) => listQuery.setPage(page)}
            />
          )}
        </div>
      </TableWrapper>
    </>
  );
}
