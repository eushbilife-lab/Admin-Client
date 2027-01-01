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
import { useEffect, useMemo, useState } from "react";
import {
  Box,
  IconButton,
  Pagination,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import healthPreferenceService from "services/healthPreference.service";
import { healthPrefernceActions } from "redux/slices/healthPrefernce";
import Tooltip from "@core/basic-components/Tooltip";
import EditNoteIcon from "@mui/icons-material/EditNote";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import StatusChip from "@core/templates/PageShell/StatusChip";
import type { healthPrefernceType } from "redux/slices/healthPrefernce";
import { optionLabel } from "utils/selectOption.util";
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
import { useModuleAccess } from "hooks/usePermissions";

type Props = {
  type: healthPrefernceType;
  addLabel: string;
  emptyMessage: string;
  blurb?: string;
};

const IMAGE_TYPES = new Set(["target", "diet", "exercise_level"]);

export default function PreferenceTable({
  type,
  addLabel,
  emptyMessage,
  blurb,
}: Props) {
  const { access } = useModuleAccess();
  const showImage = IMAGE_TYPES.has(type);
  const dispatch = useAppDispatch();
  const { refresh, refreshLoader } = useAppSelector(
    (state) => state.healthPreference
  );
  const bucket = useAppSelector((state) => state.healthPreference[type]);
  const count = bucket?.count || 0;
  const hps = bucket?.hps || [];
  const loading = bucket?.loading;

  const listQuery = useListQueryParams({ prefix: `${type}_` });
  const [sort, setSort] = useState<NameSort | "created">(
    type === "exercise_level" ? "created" : "az"
  );

  useEffect(() => {
    healthPreferenceService.getAllHp(type, listQuery.filters, dispatch);
  }, [dispatch, refresh, type, listQuery.filters]);

  useEffect(() => {
    return () => {
      dispatch(healthPrefernceActions.resetPage(type));
    };
  }, [dispatch, type]);

  const openEditor = (item?: { _id: string }) => {
    dispatch(
      modalActions.openModal({
        type: MODAL.ADD_FOODTYPE,
        data: {
          type,
          id: item?._id,
          data: item,
        },
        width: "560px",
      })
    );
  };

  const rowName = (item: any) => optionLabel(item, "") || "";
  const statusCounts = useMemo(() => countByStatus(hps), [hps]);

  const visible = useMemo(() => {
    if (sort === "created") return hps || [];
    return sortByName(hps || [], rowName, sort);
  }, [hps, sort]);

  return (
    <>
      <CatalogToolbar
        hint={blurb}
        search={listQuery.searchInput}
        onSearchChange={listQuery.setSearch}
        searchPlaceholder="Search by name or description… (⌘K)"
        searchAriaLabel="Search preferences"
        sort={sort}
        onSortChange={(v) => setSort(v as NameSort)}
        sortOptions={[
          ...(type === "exercise_level"
            ? [{ value: "created", label: "Time created" }]
            : []),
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
          access.create ? (
            <Button variant="contained" onClick={() => openEditor()}>
              {addLabel}
            </Button>
          ) : null
        }
      />

      <TableWrapper
        refreshing={refreshLoader || (!!loading && hps.length > 0)}
      >
        <TableContainer>
          <Table aria-label={addLabel} sx={adminTableSx}>
            <TableLoadingWrapper
              coloumns={showImage ? 5 : 4}
              loading={!!loading}
              length={visible.length}
              message={
                listQuery.debouncedSearch || listQuery.status !== "all"
                  ? "No rows match your search or filters."
                  : emptyMessage
              }
            >
              <TableHead>
                <TableRow>
                  {showImage ? <StyledTableCell>Image</StyledTableCell> : null}
                  <StyledTableCell>Name</StyledTableCell>
                  <StyledTableCell>Description</StyledTableCell>
                  <StyledTableCell>Status</StyledTableCell>
                  <StyledTableCellAction>Action</StyledTableCellAction>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((item: any) => {
                  const description =
                    item.description || item.en?.description || "";
                  const imageUrl = String(item.imageUrl || "").trim();
                  return (
                    <StyledTableRow key={item._id}>
                      {showImage ? (
                        <StyledTableCell>
                          {imageUrl ? (
                            <Box
                              component="img"
                              src={imageUrl}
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
                      ) : null}
                      <StyledTableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {rowName(item) || "Untitled"}
                        </Typography>
                      </StyledTableCell>
                      <StyledTableCell>
                        <Typography
                          variant="body2"
                          sx={{
                            color: description
                              ? "var(--text-secondary)"
                              : "var(--text-tertiary)",
                            maxWidth: 360,
                          }}
                        >
                          {description || "—"}
                        </Typography>
                      </StyledTableCell>
                      <StyledTableCell>
                        <StatusChip
                          label={item.status || "inactive"}
                          tone={item.status === "active" ? "ok" : "warn"}
                        />
                      </StyledTableCell>
                      <StyledTableCellAction>
                        {access.edit ? (
                          <Tooltip title="Edit">
                            <IconButton
                              size="small"
                              onClick={() => openEditor(item)}
                            >
                              <EditNoteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                        <ConfirmDeleteButton
                          title="Delete"
                          message="Are you sure you want to delete this item?"
                          onConfirm={() =>
                            healthPreferenceService.remove(
                              item._id,
                              dispatch,
                              type,
                              listQuery.filters
                            )
                          }
                        />
                      </StyledTableCellAction>
                    </StyledTableRow>
                  );
                })}
              </TableBody>
            </TableLoadingWrapper>
          </Table>
        </TableContainer>
        {count > 0 ? (
          <div className="pagination-list-bottom">
            <p>
              {count} {count === 1 ? "item" : "items"}
            </p>
            <Pagination
              variant="outlined"
              color="primary"
              page={listQuery.page}
              disabled={refreshLoader}
              count={Math.max(
                1,
                Math.ceil(count / (listQuery.limit || 10))
              )}
              onChange={(_e, page) => listQuery.setPage(page)}
            />
          </div>
        ) : null}
      </TableWrapper>
    </>
  );
}
