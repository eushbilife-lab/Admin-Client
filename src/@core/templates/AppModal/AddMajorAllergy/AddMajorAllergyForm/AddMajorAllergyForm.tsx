import ReduxFormFields from "@core/redux-fields/ReduxFormFields";
import Button from "@core/basic-components/Button";
import { modalActions } from "redux/slices/modal";
import { useAppDispatch, useAppSelector } from "redux/hooks";
import { change, formValueSelector, reduxForm } from "redux-form";
import { Box } from "@mui/material";
import { fields } from ".";
import { useTranslation } from "react-i18next";
import StoreImageField from "pages/Store/StoreImageField";

const FORM = "AddMajorAllergyForm";
const select = formValueSelector(FORM);

function AddMajorAllergyForm({ handleSubmit }: any) {
  const dispatch = useAppDispatch();
  const { t } = useTranslation();
  const imageUrl = useAppSelector((state) => select(state, "imageUrl") || "");

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <ReduxFormFields fields={fields(t)} />
        <Box mt={2} mb={1}>
          <StoreImageField
            label="Image"
            folder="catalog-allergies"
            value={imageUrl}
            onChange={(url) => dispatch(change(FORM, "imageUrl", url))}
            helperText="Shown on the user allergy catalog."
          />
        </Box>
        <br />
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            onClick={() => dispatch(modalActions.closeModal())}
          >
            {t("cancel")}
          </Button>
          <Button type="submit" disableElevation variant="contained">
            {t("save")}
          </Button>
        </Box>
      </form>
    </div>
  );
}

export default reduxForm({ form: FORM })(AddMajorAllergyForm);
