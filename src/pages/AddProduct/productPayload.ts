const choiceId = (value: any) => value?.value || value || "";

/** Brand / manufacturer are stored as display names on the product. */
const choiceLabel = (value: any) => {
  if (value == null || value === "") return "";
  if (typeof value === "string") return value;
  return String(value.label || value.name || value.En_name || "").trim();
};

const levelKeys = ["level1_id", "level2_id", "level3_id", "level4_id"] as const;

function levelText(value: any): string {
  if (value == null || value === "") return "";
  if (typeof value === "string") return value.trim();
  return String(value.label || value.en?.name || value.name || "").trim();
}

export function productLevels(values: any) {
  return Object.fromEntries(levelKeys.map((key) => [key, levelText(values[key])]));
}

export function draftLevels(values: any) {
  return Object.fromEntries(
    levelKeys.map((key) => {
      const name = levelText(values[key]);
      return [key, { name, _id: name, en: { name }, ar: { name } }];
    })
  );
}

export function productIngredients(ingredients: any = []) {
  if (typeof ingredients === "string") {
    return ingredients
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const match = part.match(/^(.*?)(?:\s*\(([\d.]+)%\))?$/);
        return {
          ingredientDescription: (match?.[1] || part).trim(),
          ingredientContent: match?.[2] || "",
          ingredientCode: "",
        };
      });
  }
  return (ingredients || []).map((item: any) => ({
    ingredientDescription: item.ingredientDescription || item.name || "",
    ingredientContent: item.ingredientContent || item.content || "",
    ingredientCode: item.ingredientCode || item.code || "",
  }));
}

function productCertificates(value: any) {
  if (typeof value === "string") {
    return value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((text) => {
        const nutri = text.match(/^Nutri-Score ([A-E])$/i);
        if (nutri) {
          const grade = nutri[1].toLowerCase();
          return {
            label: `Nutri-Score ${grade.toUpperCase()}`,
            value: grade,
            url: `https://static.openfoodfacts.org/images/misc/nutriscore-${grade}.svg`,
          };
        }
        const eco = text.match(/^Eco-Score ([A-E])$/i);
        if (eco) {
          const grade = eco[1].toLowerCase();
          return {
            label: `Eco-Score ${grade.toUpperCase()}`,
            value: grade,
            url: `https://static.openfoodfacts.org/images/attributes/dist/ecoscore-${grade}.svg`,
          };
        }
        return { label: text, value: text };
      });
  }
  return Array.isArray(value) ? value : [];
}

function foodTypeText(value: any): string {
  if (typeof value === "string") return value.trim();
  if (!Array.isArray(value)) return "";
  return value
    .map((item) => choiceLabel(item))
    .filter(Boolean)
    .join(", ");
}

export function productBody(values: any, extras: { status: string; draftId?: string; isDraft?: string | null }) {
  return {
    draftId: extras.draftId || "",
    status: extras.status,
    key: extras.isDraft || "",
    brand: choiceLabel(values.brand),
    manufacturer: choiceLabel(values.manufacturer),
    attribute_01_Flavour: values.attribute_01_Flavour || "",
    attribute_02_Other: values.attribute_02_Other,
    productionCountry: values.productionCountry,
    levels: productLevels(values),
    barcode: values.barcode,
    netWeight: values.netWeight,
    servingSize: values.servingSize,
    servingUOM: choiceId(values.servingUOM),
    weightUOM: choiceId(values.weightUOM),
    servingsPerContainer: values.servingsPerContainer,
    productName: values.productName,
    ingredients: productIngredients(values.ingredients),
    allergens: values.allergens || "",
    traces: values.traces || "",
    foodCategories: values.foodCategories || "",
    foodType: foodTypeText(values.foodType),
    processingLevel: values.processingLevel
      ? {
          label:
            values.processingLevel.label ||
            values.processingLevel.name ||
            "",
          value: Number(
            values.processingLevel.value ?? values.processingLevel.levelValue
          ),
        }
      : values.processingLevel,
    FOPLcertificates: productCertificates(values.FOPLcertificates),
    carbsCount: values.carbsCount,
    HNSSProductCategory: choiceId(values.HNSSProductCategory),
    fruitsVegNutsPercent:
      values.fruitsVegNutsPercent === "" || values.fruitsVegNutsPercent == null
        ? 0
        : values.fruitsVegNutsPercent,
  };
}
