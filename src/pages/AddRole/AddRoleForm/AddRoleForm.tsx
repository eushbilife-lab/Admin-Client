import ReduxFormFields from "@core/redux-fields/ReduxFormFields";
import Button from "@core/basic-components/Button";
import { reduxForm } from "redux-form";
import { fields } from ".";
import { useTranslation } from "react-i18next";
import { useGetRbacRolesQuery } from "redux/api/rbac/rbacApi";
import RoleService from "utils/roles.util";

function AddRoleForm({ handleSubmit }: any) {
  const {t}=useTranslation()
  const { data } = useGetRbacRolesQuery();
  const roleOptions = (data?.roles || [])
    .filter((role) => role.isActive)
    .map((role) => ({ value: role.slug, label: role.name }));
  return (
    <div>
      <div className="form">
        <form onSubmit={handleSubmit}>
          <ReduxFormFields
            fields={fields(t, roleOptions.length ? roleOptions : RoleService.getRolesOptions())}
          />
          <div className="form-actions">
          <Button
            variant="contained"
            type="submit"
            sx={{ fontSize: "14px" }}
          >
            {t("Submit")}
          </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default reduxForm({ form: "AddRoleForm" })(AddRoleForm);
