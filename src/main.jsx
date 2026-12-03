import React from "react";
import { createRoot } from "react-dom/client";
import { surveyLocalization } from "survey-core";
import "survey-core/i18n/korean";
import "survey-core/survey-core.css";
import "./styles.css";
import App from "./App.jsx";

surveyLocalization.currentLocale = "ko";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
