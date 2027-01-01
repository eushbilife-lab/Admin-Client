import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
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
import CatalogToolbar, { CatalogMetaPill } from "@core/templates/CatalogToolbar";
import Tooltip from "@core/basic-components/Tooltip";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import useListQueryParams from "hooks/useListQueryParams";
import Can from "@core/api-components/Can";
import ToasterService from "utils/toaster.util";
import {
  useGetAllExerciseIntakeQuery,
  useRemoveExerciseIntakeMutation,
} from "redux/api/exerciseIntake/exerciseIntakeApi";

const AUDIENCE = [
  { id: "all", label: "Everyone" },
  { id: "men", label: "Men" },
  { id: "women", label: "Women" },
] as const;

const EQUIPMENT = [
  { id: "all", label: "All equipment" },
  { id: "free", label: "Free" },
  { id: "dumbbell", label: "Dumbbell" },
  { id: "resistance-band", label: "Resistance band" },
] as const;

const PLACES = [
  { id: "all", label: "All places" },
  { id: "home", label: "Home" },
  { id: "gym", label: "Gym" },
  { id: "office", label: "Office" },
] as const;

const labelOf = (rows: readonly { id: string; label: string }[], value?: string) =>
  rows.find((row) => row.id === value)?.label || "—";

function FilterRow({
  value,
  options,
  onChange,
}: {
  value: string;
  options: readonly { id: string; label: string }[];
  onChange: (id: string) => void;
}) {
  return (
    <div className="catalog-meta" style={{ marginTop: 8 }}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={`catalog-pill${value === option.id ? " is-active" : ""}`}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default function ExerciseIntake() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const listQuery = useListQueryParams({ defaultLimit: 10 });
  const audience = searchParams.get("audience") || "all";
  const equipment = searchParams.get("equipment") || "all";
  const place = searchParams.get("place") || "all";

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    next.set("page", "1");
    setSearchParams(next);
  };

  const { data, isLoading, isFetching } = useGetAllExerciseIntakeQuery({
    page: listQuery.page,
    page_size: listQuery.limit,
    ...(listQuery.debouncedSearch ? { name: listQuery.debouncedSearch } : {}),
    ...(audience !== "all" ? { audience } : {}),
    ...(equipment !== "all" ? { equipment } : {}),
    ...(place !== "all" ? { place } : {}),
  });
  const [removeExercise] = useRemoveExerciseIntakeMutation();

  const exercises = data?.exercises || [];
  const count = data?.count ?? 0;
  const pageSize = listQuery.limit || 10;
  const pageCount = Math.max(1, Math.ceil(count / pageSize) || 1);
  const filtered = audience !== "all" || equipment !== "all" || place !== "all" || Boolean(listQuery.debouncedSearch);

  useEffect(() => {
    if (isLoading || count === 0) return;
    if (listQuery.page > pageCount) listQuery.setPage(pageCount);
  }, [count, isLoading, listQuery.page, listQuery.setPage, pageCount]);

  return (
    <PageShell
      kicker="Exercise"
      title="Exercise"
      subtitle="Search the list, or filter by who it is for, the equipment, and where it is done. Add exercise opens a separate page."
      actions={
        <Can module="exercise_intake" action="create">
        <Button variant="contained" onClick={() => navigate("/exercise-intake/new")}>
          Add exercise
        </Button>
        </Can>
      }
    >
      <CatalogToolbar
        hint="Free means no equipment. Men and Women also include exercises saved for everyone."
        search={listQuery.searchInput}
        onSearchChange={listQuery.setSearch}
        searchPlaceholder="Search exercises… (⌘K)"
        searchAriaLabel="Search exercises"
        meta={
          <>
            <CatalogMetaPill>{count} total</CatalogMetaPill>
            <CatalogMetaPill>{exercises.length} showing</CatalogMetaPill>
          </>
        }
      />
      <FilterRow value={audience} options={AUDIENCE} onChange={(id) => setFilter("audience", id)} />
      <FilterRow value={equipment} options={EQUIPMENT} onChange={(id) => setFilter("equipment", id)} />
      <FilterRow value={place} options={PLACES} onChange={(id) => setFilter("place", id)} />

      <TableWrapper refreshing={isFetching && exercises.length > 0}>
        <TableContainer sx={{ width: "100%", maxHeight: "calc(100vh - 320px)", overflow: "auto" }}>
          <Table aria-label="Exercises" stickyHeader sx={{ ...adminTableSx, minWidth: 980 }}>
            {isLoading && exercises.length === 0 ? null : (
              <TableHead>
                <TableRow>
                  <StyledTableCell>Name</StyledTableCell>
                  <StyledTableCell>Calories</StyledTableCell>
                  <StyledTableCell>Time</StyledTableCell>
                  <StyledTableCell>Who</StyledTableCell>
                  <StyledTableCell>Equipment</StyledTableCell>
                  <StyledTableCell>Place</StyledTableCell>
                  <StyledTableCell>Activity</StyledTableCell>
                  <StyledTableCellAction>Action</StyledTableCellAction>
                </TableRow>
              </TableHead>
            )}
            <TableLoadingWrapper
              coloumns={8}
              loading={isLoading}
              length={exercises.length}
              message={filtered ? "No exercises match these filters." : "No exercises yet."}
            >
              <TableBody>
                {exercises.map((row) => (
                  <StyledTableRow key={row._id}>
                    <StyledTableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {row.name}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell sx={{ whiteSpace: "nowrap" }}>{row.calories} kcal</StyledTableCell>
                    <StyledTableCell sx={{ whiteSpace: "nowrap" }}>
                      {row.time} {row.timeUnit}
                    </StyledTableCell>
                    <StyledTableCell>
                      <StatusChip label={labelOf(AUDIENCE, row.audience || "both")} tone="info" />
                    </StyledTableCell>
                    <StyledTableCell>{labelOf(EQUIPMENT, row.equipment)}</StyledTableCell>
                    <StyledTableCell>{labelOf(PLACES, row.place)}</StyledTableCell>
                    <StyledTableCell>
                      {row.forAllLevels ? "Every level" : row.activityLevelName || "—"}
                    </StyledTableCell>
                    <StyledTableCellAction>
                      <Can module="exercise_intake" action="edit">
                      <Tooltip title="Edit">
                        <IconButton onClick={() => navigate(`/exercise-intake/${row._id}`)}>
                          <EditNoteIcon />
                        </IconButton>
                      </Tooltip>
                      </Can>
                      <ConfirmDeleteButton
                        title="Remove exercise"
                        message={`Remove “${row.name}”?`}
                        onConfirm={async () => {
                          try {
                            await removeExercise(row._id).unwrap();
                            ToasterService.showSuccess("Exercise removed");
                          } catch (error: any) {
                            ToasterService.showError(
                              error?.response?.data?.message ||
                                error?.data?.message ||
                                "Could not remove exercise"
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
          label={count === 1 ? "exercise" : "exercises"}
          onPageChange={listQuery.setPage}
          onPageSizeChange={listQuery.setLimit}
        />
      </TableWrapper>
    </PageShell>
  );
}
