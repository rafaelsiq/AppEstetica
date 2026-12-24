// Acompanhamento de limpeza de pele: opções da sessão (profissional) e do retorno (cliente).

export const SKIN_SESSION_TYPE = "Limpeza de pele";

export const SKIN_SESSION_FIELDS = [
  { key: "skinType", label: "Tipo de pele", options: ["Normal", "Seca", "Oleosa", "Mista", "Sensível"] },
  { key: "acne", label: "Acne", options: ["Nenhuma", "Leve", "Moderada", "Intensa"] },
  {
    key: "conditions",
    label: "O que foi observado",
    multi: true,
    options: ["Cravos", "Miliuns", "Espinhas inflamadas", "Oleosidade excessiva", "Desidratação", "Manchas", "Poros dilatados", "Sensibilidade"]
  },
  {
    key: "steps",
    label: "Etapas realizadas",
    multi: true,
    options: ["Higienização", "Esfoliação", "Emoliência", "Extração", "Alta frequência", "Máscara calmante", "Protetor solar"]
  },
  {
    key: "reaction",
    label: "Reação da pele",
    multi: true,
    options: ["Sem reação", "Vermelhidão", "Ardência", "Sensibilidade", "Sangramento leve"]
  },
  { key: "products", label: "Produtos utilizados", text: true },
  { key: "homeCare", label: "Orientações para casa", text: true }
];

export const SKIN_FEEDBACK_STEPS = [
  {
    key: "skinFeel",
    kind: "single",
    title: "Como está a sua pele hoje?",
    options: ["Macia e confortável", "Repuxando ou ressecada", "Oleosa", "Sensível ou ardendo"]
  },
  {
    key: "skinReactions",
    kind: "multi",
    title: "Apareceu alguma destas reações?",
    options: ["Nenhuma", "Vermelhidão", "Ardência", "Coceira", "Descamação", "Novas espinhas", "Manchas", "Inchaço"]
  },
  {
    key: "skinRedness",
    kind: "single",
    title: "Quanto tempo a pele ficou vermelha?",
    options: ["Não ficou vermelha", "Poucas horas", "Até 1 dia", "Mais de 1 dia"]
  },
  { key: "skinSunscreen", kind: "single", title: "Está usando protetor solar todos os dias?", options: ["Sim", "Às vezes", "Não"] },
  { key: "skinHomeCare", kind: "single", title: "Conseguiu seguir os cuidados em casa?", options: ["Sim", "Em parte", "Não"] },
  {
    key: "skinSatisfaction",
    kind: "single",
    title: "O que você achou do resultado?",
    options: [
      { value: "5", label: "Amei" },
      { value: "4", label: "Gostei" },
      { value: "3", label: "Foi razoável" },
      { value: "2", label: "Gostei pouco" },
      { value: "1", label: "Não gostei" }
    ]
  }
];

const optionValue = (option) => (typeof option === "string" ? option : option.value);
const optionLabel = (option) => (typeof option === "string" ? option : option.label);

export function sanitizeSkinFeedback(raw = {}) {
  const answers = {};
  SKIN_FEEDBACK_STEPS.forEach((step) => {
    const allowed = step.options.map(optionValue);
    if (step.kind === "multi") {
      const values = (Array.isArray(raw[step.key]) ? raw[step.key] : []).filter((item) => allowed.includes(item));
      if (values.length) {
        answers[step.key] = values;
      }
    } else if (allowed.includes(raw[step.key])) {
      answers[step.key] = raw[step.key];
    }
  });
  return answers;
}

// Só os campos preenchidos, para uma sessão sem dados não virar registro.
export function cleanSkin(skin = {}) {
  return Object.fromEntries(
    Object.entries(skin || {})
      .map(([key, value]) => [key, typeof value === "string" ? value.trim() : value])
      .filter(([, value]) => (Array.isArray(value) ? value.length : Boolean(value)))
  );
}

export function skinEntries(skin = {}) {
  const fields = [
    ...SKIN_SESSION_FIELDS,
    ...SKIN_FEEDBACK_STEPS.map((step) => ({ key: step.key, label: step.title, options: step.options }))
  ];
  return fields
    .filter((field) => skin?.[field.key] && (!Array.isArray(skin[field.key]) || skin[field.key].length))
    .map((field) => {
      const show = (value) => {
        const match = (field.options || []).find((option) => optionValue(option) === value);
        return match ? optionLabel(match) : value;
      };
      const value = skin[field.key];
      return { key: field.key, label: field.label, value: Array.isArray(value) ? value.map(show).join(", ") : show(value) };
    });
}

export function skinSummary(skin = {}) {
  return [
    skin.skinType ? `Pele ${skin.skinType.toLowerCase()}` : "",
    skin.acne ? `Acne ${skin.acne.toLowerCase()}` : "",
    skin.skinFeel || "",
    skin.skinSatisfaction ? `Nota ${skin.skinSatisfaction} de 5` : ""
  ].filter(Boolean);
}

const ACNE_LEVELS = ["Nenhuma", "Leve", "Moderada", "Intensa"];

export function skinSeries(checkpoints) {
  const points = (pick) => checkpoints
    .map((item) => ({ date: item.date, value: pick(item.skin || {}) }))
    .filter((item) => item.date && item.value !== null);
  return {
    acne: points((skin) => (ACNE_LEVELS.includes(skin.acne) ? ACNE_LEVELS.indexOf(skin.acne) : null)),
    satisfaction: points((skin) => (skin.skinSatisfaction ? Number(skin.skinSatisfaction) : null))
  };
}

const YES_NO = [{ value: "sim", label: "Sim" }, { value: "nao", label: "Não" }];

// Perguntas antes do procedimento, na ficha preenchida pela cliente e pela profissional.
export const SKIN_INTAKE_TRIGGER = {
  key: "skinCare",
  kind: "single",
  title: "Você vai fazer limpeza de pele?",
  label: "Vai fazer limpeza de pele",
  options: YES_NO
};

export const SKIN_INTAKE_STEPS = [
  { key: "skinType", kind: "single", title: "Como você percebe a sua pele?", label: "Tipo de pele percebido", options: ["Normal", "Seca", "Oleosa", "Mista", "Não sei"] },
  {
    key: "skinConcerns",
    kind: "multi",
    title: "O que mais te incomoda na pele?",
    label: "Principais incômodos",
    options: ["Cravos", "Espinhas", "Oleosidade", "Ressecamento", "Manchas", "Poros abertos", "Linhas de expressão"]
  },
  { key: "skinSensitive", kind: "single", title: "Sua pele fica vermelha ou irritada com facilidade?", label: "Pele sensível", options: YES_NO },
  {
    key: "skinActives",
    kind: "multi",
    title: "Usou algum destes no último mês?",
    label: "Uso no último mês",
    options: ["Ácidos no rosto", "Retinol ou tretinoína", "Isotretinoína (Roacutan)", "Antibiótico para acne", "Nenhum"]
  },
  { key: "skinAllergy", kind: "single", title: "Tem alergia a cosmético ou medicamento?", label: "Alergia a cosmético ou medicamento", options: YES_NO },
  { key: "skinRecent", kind: "single", title: "Nos últimos dias tomou sol forte ou fez peeling, laser ou depilação no rosto?", label: "Sol forte ou procedimento recente", options: YES_NO },
  { key: "skinDailySunscreen", kind: "single", title: "Usa protetor solar no dia a dia?", label: "Protetor solar no dia a dia", options: ["Sim", "Às vezes", "Não"] }
];

export const SKIN_INTAKE_FIELDS = [SKIN_INTAKE_TRIGGER, ...SKIN_INTAKE_STEPS];

export function emptySkinIntake() {
  return Object.fromEntries(SKIN_INTAKE_FIELDS.map((field) => [field.key, field.kind === "multi" ? [] : ""]));
}

export function normalizeSkinIntake(data = {}) {
  return Object.fromEntries(SKIN_INTAKE_FIELDS.map((field) => {
    const allowed = field.options.map(optionValue);
    const value = data[field.key];
    if (field.kind === "multi") {
      return [field.key, Array.isArray(value) ? value.filter((item) => allowed.includes(item)) : []];
    }
    return [field.key, allowed.includes(value) ? value : ""];
  }));
}

export function skinIntakeText(field, value) {
  const show = (item) => {
    const match = field.options.find((option) => optionValue(option) === item);
    return match ? optionLabel(match) : item;
  };
  const list = (Array.isArray(value) ? value : [value]).filter(Boolean);
  return list.length ? list.map(show).join(", ") : "Não informado";
}
