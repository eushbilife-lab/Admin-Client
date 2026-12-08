import ReduxFormFields from "@core/redux-fields/ReduxFormFields";
import Button from "@core/basic-components/Button";
import { modalActions } from "redux/slices/modal";
import { useAppDispatch, useAppSelector } from "redux/hooks";
import { change, formValueSelector, reduxForm } from "redux-form";
import { Box, Typography } from "@mui/material";
import { preferenceFields } from ".";
import StoreImageField from "pages/Store/StoreImageField";

const FORM = "AddFoodTypeForm";
const select = formValueSelector(FORM);

function AddFoodTypeForm({ handleSubmit }: any) {
  const dispatch = useAppDispatch();
  const type = useAppSelector((state) => state.modal.data?.type);
  const imageUrl = useAppSelector((state) => select(state, "imageUrl") || "");
  const fields = preferenceFields(type);
  const showImage = type === "target" || type === "diet" || type === "exercise_level";
  const folder =
    type === "diet" ? "catalog-diets" : type === "exercise_level" ? "catalog-activity" : "catalog-goals";

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Typography
        variant="body2"
        sx={{ color: "var(--text-secondary)", mb: 2, lineHeight: 1.5 }}
      >
        Add a clear name and a short description so members and staff know what
        this option means.
      </Typography>
      <ReduxFormFields fields={fields} />
      {showImage && (
        <Box mt={2} mb={1}>
          <StoreImageField
            label="Image"
            folder={folder}
            value={imageUrl}
            onChange={(url) => dispatch(change(FORM, "imageUrl", url))}
            helperText="Uploaded to Spaces and saved on this catalog row."
          />
        </Box>
      )}
      <Box display="flex" gap={1.5} mt={2.5}>
        <Button
          variant="outlined"
          onClick={() => dispatch(modalActions.closeModal())}
        >
          Cancel
        </Button>
        <Button type="submit" disableElevation variant="contained">
          Save
        </Button>
      </Box>
    </form>
  );
}

export default reduxForm({ form: FORM })(AddFoodTypeForm);
