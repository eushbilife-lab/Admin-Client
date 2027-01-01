import { lazy } from "react";

// Public Routes
const Login = lazy(() => import("pages/Login"));
const ForgotPassword = lazy(() => import("pages/ForgotPassword"));

// Product Routes
const Product = lazy(() => import("pages/Product"));
const AddProduct = lazy(() => import("pages/AddProduct"));
const UpdateProduct = lazy(() => import("pages/AddProduct"));
const CatalogProductForm = lazy(() => import("pages/Product/CatalogProductForm"));
const UpdateDraftProduct = lazy(() => import("pages/AddProduct"));


// Level Routes
const Level1 = lazy(() => import("pages/Level1"));
const Level2 = lazy(() => import("pages/Level2"));
const Level3 = lazy(() => import("pages/Level3"));
const Level4 = lazy(() => import("pages/Level4"));
// Add Levels Routes
const AddLevel1 = lazy(() => import("pages/AddLevel1"));
const AddLevel2 = lazy(() => import("pages/AddLevel2"));
const AddLevel3 = lazy(() => import("pages/AddLevel3"));
const AddLevel4 = lazy(() => import("pages/AddLevel4"));
// Update Level Routes
const UpdateLevel1 = lazy(() => import("pages/AddLevel1"));
const UpdateLevel2 = lazy(() => import("pages/AddLevel2"));
const UpdateLevel3 = lazy(() => import("pages/AddLevel3"));
const UpdateLevel4 = lazy(() => import("pages/AddLevel4"));

// Rda Routes
const Rda = lazy(() => import("pages/AddRda"));
const Score = lazy(() => import("pages/Scores"));
const AddScores = lazy(() => import("pages/AddScore"));
const UpdateScores = lazy(() => import("pages/AddScore"));

const Nutrient = lazy(() => import("pages/Nutrition"));
const Allergy = lazy(() => import("pages/Allergies"));

const FoodIntolerance = lazy(() => import("pages/FoodIntolerance"));
// Dynamic Routes
const Dynamics = lazy(() => import("pages/AddDynamic"));
const Dashboard = lazy(() => import("pages/Dashboard"));
const Analytics = lazy(() => import("pages/Analytics"));
const Recipes = lazy(() => import("pages/Recipes"));
const Filters = lazy(() => import("pages/Filters"));
const RecipeEditor = lazy(() => import("pages/Recipes/RecipeEditor"));
const StoreProducts = lazy(() => import("pages/Store/Products"));
const StoreProductEditor = lazy(() => import("pages/Store/Products/StoreProductEditor"));
const StoreCategories = lazy(() => import("pages/Store/Categories"));
const StoreSupplementTypes = lazy(() => import("pages/Store/SupplementTypes"));
const AssessmentQuestions = lazy(
  () => import("pages/Store/AssessmentQuestions")
);
const AssessmentCatalog = lazy(() => import("pages/Store/AssessmentCatalog"));
const AssessmentResults = lazy(
  () => import("pages/Users/AssessmentResults")
);
const AssessmentResultDetail = lazy(
  () => import("pages/Users/AssessmentResultDetail")
);
const StoreBanners = lazy(() => import("pages/Store/Banners"));
const StoreBannerEditor = lazy(() => import("pages/Store/Banners/StoreBannerEditor"));
const StoreOrders = lazy(() => import("pages/Store/Orders"));
const StorePreprocessing = lazy(() => import("pages/Store/Orders/StorePreprocessing"));
const StoreOrderDetail = lazy(() => import("pages/Store/Orders/StoreOrderDetail"));
const StorePromos = lazy(() => import("pages/Store/Promos"));
const StorePayments = lazy(() => import("pages/Store/Payments"));
const StorePaymentDetail = lazy(
  () => import("pages/Store/Payments/StorePaymentDetail")
);
const DietPlans = lazy(() => import("pages/DietPlans"));
const DietPlanDocumentDetail = lazy(
  () => import("pages/DietPlans/DietPlanDocumentDetail")
);
const Formulas = lazy(() => import("pages/Formulas"));
const MealPlans = lazy(() => import("pages/MealPlans"));
const MealPlanEditor = lazy(() => import("pages/MealPlans/MealPlanEditor"));
const Subscriptions = lazy(() => import("pages/Subscriptions"));
const Dietitians = lazy(() => import("pages/Dietitians"));
const NutritionistRequests = lazy(() => import("pages/NutritionistRequests"));
const Legal = lazy(() => import("pages/Legal"));
const Settings = lazy(() => import("pages/Settings"));
const MemberDetail = lazy(() => import("pages/Members"));
const DietitianQueue = lazy(() => import("pages/Queue"));
const Lifestyle = lazy(() => import("pages/Lifestyle"));
const Ingredients = lazy(() => import("pages/Ingredients"));
const Exercises = lazy(() => import("pages/Exercises"));
const Brands = lazy(() => import("pages/Brands"));
const Servings = lazy(() => import("pages/Servings"));
const ProcessingLevels = lazy(() => import("pages/ProcessingLevels"));
const FoodIntake = lazy(() => import("pages/FoodIntake"));
const FoodIntakeForm = lazy(() => import("pages/FoodIntake/FoodIntakeForm"));
const ExerciseIntake = lazy(() => import("pages/ExerciseIntake"));
const ExerciseIntakeForm = lazy(() => import("pages/ExerciseIntake/ExerciseIntakeForm"));
const ScanDesk = lazy(() => import("pages/Scans"));
const AppDesk = lazy(() => import("pages/AppDesk"));
// const UpdateDynamics = lazy(() => import("../@core/templates/AppModal/AddIngredients"));

//Role Routes
const Roles = lazy(() => import("pages/RolesPermissions"));
const AddRoles = lazy(() => import("pages/AddRole"));
const UpdateRoles = lazy(() => import("pages/AddRole"));

//Product Reviews Routes
const Reviews = lazy(() => import("pages/Reviews"));
const AppReviews = lazy(() => import("pages/AppReviews"));

// Users
const Users = lazy(() => import("pages/Users"));
const Profiles = lazy(() => import("pages/Profiles"));
const UpdateUsers = lazy(() => import("pages/AddUser"));

//Product Contacts Routes
const Contacts = lazy(() => import("pages/AddContactUs"));

//Product Notifications Routes
const Notifications = lazy(() => import("pages/Notifications"));
const CareAlerts = lazy(() => import("pages/CareAlerts"));
const Inbox = lazy(() => import("pages/Inbox"));

const AddNotifications = lazy(() => import("pages/AddNotifications"));

const UpdateNotifications = lazy(() => import("pages/AddNotifications"));

export { default } from "./AppRoutes";

export interface IRoute {
  path: string;
  element: JSX.Element;
}

export const conditionalRoutes: IRoute[] = [];

export const public_routes: IRoute[] = [
  { path: "/", element: <Login /> },
  { path: "forgot-password", element: <ForgotPassword /> },
];


export const private_routes: IRoute[] = [

  { path: "/dashboard", element: <Dashboard /> },
  { path: "/analytics", element: <Analytics /> },
  { path: "/recipes", element: <Recipes /> },
  { path: "/filters", element: <Filters /> },
  { path: "/recipes/new", element: <RecipeEditor /> },
  { path: "/recipes/:id", element: <RecipeEditor /> },
  { path: "/store/sections", element: <StoreCategories /> },
  { path: "/store/supplement-types", element: <StoreSupplementTypes /> },
  { path: "/store/assessment-questions", element: <AssessmentQuestions /> },
  { path: "/store/assessment-catalog", element: <AssessmentCatalog /> },
  { path: "/store/products", element: <StoreProducts /> },
  { path: "/store/products/new", element: <StoreProductEditor /> },
  { path: "/store/products/:id", element: <StoreProductEditor /> },
  { path: "/store/banners", element: <StoreBanners /> },
  { path: "/store/banners/new", element: <StoreBannerEditor /> },
  { path: "/store/banners/:id", element: <StoreBannerEditor /> },
  { path: "/store/orders", element: <StoreOrders /> },
  { path: "/store/preprocessing", element: <StorePreprocessing /> },
  { path: "/store/orders/:id", element: <StoreOrderDetail /> },
  { path: "/store/promos", element: <StorePromos /> },
  { path: "/store/payments", element: <StorePayments /> },
  { path: "/store/payments/:id", element: <StorePaymentDetail /> },
  { path: "/diet-plans", element: <DietPlans /> },
  { path: "/diet-plans/documents/:id", element: <DietPlanDocumentDetail /> },
  { path: "/formulas", element: <Formulas /> },
  { path: "/meal-plans", element: <MealPlans /> },
  { path: "/meal-plans/new", element: <MealPlanEditor /> },
  { path: "/meal-plans/:id", element: <MealPlanEditor /> },
  { path: "/subscriptions", element: <Subscriptions /> },
  { path: "/dietitians", element: <Dietitians /> },
  { path: "/nutritionist-requests", element: <NutritionistRequests /> },
  { path: "/legal", element: <Legal /> },
  { path: "/settings", element: <Settings /> },
  { path: "/queue", element: <DietitianQueue /> },
  { path: "/app", element: <AppDesk /> },
  { path: "/scans", element: <ScanDesk /> },
  { path: "/lifestyle", element: <Lifestyle /> },
  { path: "/activity-level", element: <Lifestyle /> },
  { path: "/goals", element: <Lifestyle /> },
  { path: "/additional-goals", element: <Lifestyle /> },
  { path: "/food-interest", element: <Lifestyle /> },
  { path: "/diets", element: <Lifestyle /> },
  { path: "/temporary-concerns", element: <Lifestyle /> },
  { path: "/health-issues", element: <Lifestyle /> },
  { path: "/addictives", element: <Lifestyle /> },
  { path: "/biggest-differences", element: <Lifestyle /> },
  { path: "/products", element: <Product /> },
  { path: "/catalog-2", element: <Product /> },
  { path: "/add-product", element: <CatalogProductForm /> },
  { path: "/add-catalog-2", element: <AddProduct /> },
  { path: "/update-product/:id", element: <CatalogProductForm /> },
  { path: "/update-catalog-2/:id", element: <UpdateProduct /> },
  { path: "/update-draftProduct/:id", element: <UpdateDraftProduct /> },
  { path: "/ingredients", element: <Ingredients /> },
  { path: "/exercises", element: <Exercises /> },
  { path: "/brands", element: <Brands /> },
  { path: "/servings", element: <Servings /> },
  { path: "/processing-levels", element: <ProcessingLevels /> },
  { path: "/food-intake", element: <FoodIntake /> },
  { path: "/food-intake/new", element: <FoodIntakeForm /> },
  { path: "/food-intake/:id", element: <FoodIntakeForm /> },
  { path: "/exercise-intake", element: <ExerciseIntake /> },
  { path: "/exercise-intake/new", element: <ExerciseIntakeForm /> },
  { path: "/exercise-intake/:id", element: <ExerciseIntakeForm /> },

  { path: "/level1", element: <Level1 /> },
  { path: "/add-level1", element: <AddLevel1 /> },
  { path: "/update-level1/:id", element: <UpdateLevel1 /> },


  { path: "/level2", element: <Level2 /> },
  { path: "/add-level2", element: <AddLevel2 /> },
  { path: "/update-level2/:id", element: <UpdateLevel2 /> },


  { path: "/level3", element: <Level3 /> },
  { path: "/add-level3", element: <AddLevel3 /> },
  { path: "/update-level3/:id", element: <UpdateLevel3 /> },


  { path: "/level4", element: <Level4 /> },
  { path: "/add-level4", element: <AddLevel4 /> },
  { path: "/update-level4/:id", element: <UpdateLevel4 /> },


  { path: "/rda", element: <Rda /> },


  { path: "/nutrient", element: <Nutrient /> },


  { path: "/allergies", element: <Allergy /> },

  { path: "/food-intolerance", element: <FoodIntolerance /> },

  { path: "/dynamics", element: <Dynamics /> },
  // { path: "/update-Dynamics", element: <UpdateDynamics /> },


  { path: "/roles", element: <Roles /> },
  { path: "/add-role", element: <AddRoles /> },
  { path: "/update-role/:id", element: <UpdateRoles /> },

  
  { path: "/scores", element: <Score /> },
  { path: "/add-score", element: <AddScores /> },
  { path: "/update-score/:id", element: <UpdateScores /> },

  { path: "/reviews", element: <Reviews /> },
  { path: "/app-reviews", element: <AppReviews /> },
  { path: "/contacts", element: <Contacts /> },
  
  { path: "/users", element: <Users/> },
  { path: "/users/assessment-results", element: <AssessmentResults /> },
  {
    path: "/users/assessment-results/:id",
    element: <AssessmentResultDetail />,
  },
  { path: "/profiles", element: <Profiles/> },
  { path: "/members/:id", element: <MemberDetail /> },
  { path: "/update-users/:id", element: <UpdateUsers/> },


  { path: "/inbox", element: <Inbox /> },
  { path: "/notifications", element: <Notifications/> },
  { path: "/notifications/care", element: <CareAlerts /> },
  { path: "/add-Notifications", element: <Notifications/> },
  { path: "/add-notifications", element: <Notifications/> },
  { path: "/update-notifications/:id", element: <UpdateNotifications/> },
  
];
export const admin_private_routes: IRoute[] = [];
export const globalAdmin_private_routes: IRoute[] = [];


export const data_entry_private_routes: IRoute[] = [
  { path: "/dashboard", element: <Dashboard /> },
  { path: "/inbox", element: <Inbox /> },
  { path: "/products", element: <Product /> },
  { path: "/catalog-2", element: <Product /> },
  { path: "/add-product", element: <CatalogProductForm /> },
  { path: "/add-catalog-2", element: <AddProduct /> },
];

export const data_author_private_routes: IRoute[] = [
  { path: "/dashboard", element: <Dashboard /> },
  { path: "/inbox", element: <Inbox /> },
  { path: "/products", element: <Product /> },
  { path: "/catalog-2", element: <Product /> },
  { path: "/add-product", element: <CatalogProductForm /> },
  { path: "/add-catalog-2", element: <AddProduct /> },
  { path: "/update-product/:id", element: <CatalogProductForm /> },
  { path: "/update-catalog-2/:id", element: <UpdateProduct /> },
];
