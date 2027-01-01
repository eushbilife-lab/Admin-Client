import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  IconButton,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import EditNoteIcon from "@mui/icons-material/EditNote";
import PageShell from "@core/templates/PageShell";
import TableWrapper from "@core/templates/TableWrapper";
import TableLoadingWrapper from "@core/templates/TableLoadingWrapper";
import ListPagination from "@core/templates/ListPagination";
import StatusChip from "@core/templates/PageShell/StatusChip";
import {
  StyledTableCell,
  StyledTableCellAction,
  StyledTableRow,
  adminTableSx,
} from "@core/templates/Tables";
import CatalogToolbar, {
  CatalogMetaPill,
} from "@core/templates/CatalogToolbar";
import Tooltip from "@core/basic-components/Tooltip";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import useListQueryParams from "hooks/useListQueryParams";
import Can from "@core/api-components/Can";
import ToasterService from "utils/toaster.util";
import {
  useGetAllFoodIntakeQuery,
  useRemoveFoodIntakeMutation,
  type FoodIntakeLine,
} from "redux/api/foodIntake/foodIntakeApi";

const MEALS = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
] as const;

const mealLabel = (value: string) =>
  MEALS.find((meal) => meal.value === value)?.label || value;

function FactList({ rows }: { rows?: FoodIntakeLine[] }) {
  if (!rows?.length) {
    return (
      <Typography variant="body2" sx={{ color: "var(--text-tertiary)" }}>
        —
      </Typography>
    );
  }
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, maxWidth: 320 }}>
      {rows.map((row, index) => (
        <span
          key={`${row.name}-${row.unit}-${index}`}
          style={{
            fontSize: 12,
            lineHeight: 1.3,
            padding: "3px 8px",
            borderRadius: 999,
            whiteSpace: "nowrap",
            background: "var(--color-canvas, #f5f9eb)",
            border: "1px solid var(--border-color, #e6e6e6)",
          }}
        >
          {row.name} {row.amount} {row.unit}
        </span>
      ))}
    </div>
  );
}

export default function FoodIntake() {
  const navigate = useNavigate();
  const listQuery = useListQueryParams({ defaultLimit: 10 });
  const mealType = listQuery.status !== "all" ? listQuery.status : undefined;
  const { data, isLoading, isFetching } = useGetAllFoodIntakeQuery({
    page: listQuery.page,
    page_size: listQuery.limit,
    ...(listQuery.debouncedSearch ? { name: listQuery.debouncedSearch } : {}),
    ...(mealType ? { mealType } : {}),
  });
  const [removeFood] = useRemoveFoodIntakeMutation();

  const foods = data?.foods || [];
  const count = data?.count ?? 0;
  const pageSize = listQuery.limit || 25;
  const pageCount = Math.max(1, Math.ceil(count / pageSize) || 1);

  useEffect(() => {
    if (isLoading || count === 0) return;
    if (listQuery.page > pageCount) listQuery.setPage(pageCount);
  }, [count, isLoading, listQuery.page, listQuery.setPage, pageCount]);

  return (
    <PageShell
      kicker="Food Intake"
      title="Food"
      subtitle="Search and filter the list. Add food opens a separate page."
      actions={
        <Can module="food_intake" action="create">
        <Button variant="contained" onClick={() => navigate("/food-intake/new")}>
          Add food
        </Button>
        </Can>
      }
    >
      <CatalogToolbar
        hint="Search the list, or filter by meal."
        search={listQuery.searchInput}
        onSearchChange={listQuery.setSearch}
        searchPlaceholder="Search foods… (⌘K)"
        searchAriaLabel="Search foods"
        meta={
          <>
            <CatalogMetaPill>{count} total</CatalogMetaPill>
            <CatalogMetaPill>{foods.length} showing</CatalogMetaPill>
          </>
        }
        chips={[
          { id: "all", label: "All" },
          ...MEALS.map((meal) => ({ id: meal.value, label: meal.label })),
        ]}
        activeChip={listQuery.status}
        onChipChange={(id) => listQuery.setStatus(id)}
      />

      <TableWrapper refreshing={isFetching && foods.length > 0}>
        <TableContainer
          sx={{ width: "100%", maxHeight: "calc(100vh - 240px)", overflow: "auto" }}
        >
          <Table
            aria-label="Food intake"
            stickyHeader
            sx={{ ...adminTableSx, minWidth: 960 }}
          >
            {isLoading && foods.length === 0 ? null : (
              <TableHead>
                <TableRow>
                  <StyledTableCell>Name</StyledTableCell>
                  <StyledTableCell>Calories</StyledTableCell>
                  <StyledTableCell>Serving</StyledTableCell>
                  <StyledTableCell>Type</StyledTableCell>
                  <StyledTableCell>Nutrients</StyledTableCell>
                  <StyledTableCell>Vitamins</StyledTableCell>
                  <StyledTableCell>Minerals</StyledTableCell>
                  <StyledTableCellAction>Action</StyledTableCellAction>
                </TableRow>
              </TableHead>
            )}
            <TableLoadingWrapper
              coloumns={8}
              loading={isLoading}
              length={foods.length}
              message={
                listQuery.debouncedSearch || listQuery.status !== "all"
                  ? "No foods match your search or meal."
                  : "No foods yet."
              }
            >
              <TableBody>
                {foods.map((row) => (
                  <StyledTableRow key={row._id}>
                    <StyledTableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {row.name}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell sx={{ whiteSpace: "nowrap" }}>
                      {row.calories} kcal
                    </StyledTableCell>
                    <StyledTableCell sx={{ whiteSpace: "nowrap" }}>
                      {row.amount == null ? "—" : `${row.amount} ${row.unit}`}
                    </StyledTableCell>
                    <StyledTableCell>
                      <StatusChip label={mealLabel(row.mealType)} tone="info" />
                    </StyledTableCell>
                    <StyledTableCell>
                      <FactList rows={row.nutrients} />
                    </StyledTableCell>
                    <StyledTableCell>
                      <FactList rows={row.vitamins} />
                    </StyledTableCell>
                    <StyledTableCell>
                      <FactList rows={row.minerals} />
                    </StyledTableCell>
                    <StyledTableCellAction>
                      <Can module="food_intake" action="edit">
                      <Tooltip title="Edit">
                        <IconButton onClick={() => navigate(`/food-intake/${row._id}`)}>
                          <EditNoteIcon />
                        </IconButton>
                      </Tooltip>
                      </Can>
                      <ConfirmDeleteButton
                        title="Remove food"
                        message={`Remove “${row.name}” from ${mealLabel(row.mealType)}?`}
                        onConfirm={async () => {
                          try {
                            await removeFood(row._id).unwrap();
                            ToasterService.showSuccess("Food removed");
                          } catch (error: any) {
                            ToasterService.showError(
                              error?.response?.data?.message ||
                                error?.data?.message ||
                                "Could not remove food"
                            );
                          }
                        }}
                      />
                    </StyledTableCellAction>
                  </StyledTableRow>
                ))}
              </TableBody>
            </TableLoadingWrapper>
          </Table>
        </TableContainer>
        <ListPagination
          count={count}
          page={Math.min(listQuery.page, pageCount)}
          pageSize={pageSize}
          disabled={isFetching}
          label={count === 1 ? "food" : "foods"}
          onPageChange={listQuery.setPage}
          onPageSizeChange={listQuery.setLimit}
        />
      </TableWrapper>
    </PageShell>
  );
}
