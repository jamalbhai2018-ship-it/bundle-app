import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider as AppBridgeProvider } from "@shopify/app-bridge-react";
import { AppProvider as PolarisProvider } from "@shopify/polaris";
import "@shopify/polaris/build/esm/styles.css";
import enTranslations from "@shopify/polaris/locales/en.json";
import App from "./App";

const apiKey = process.env.SHOPIFY_API_KEY || "";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppBridgeProvider
        config={{
          apiKey,
          host: new URLSearchParams(window.location.search).get("host") || "",
          forceRedirect: true,
        }}
      >
        <PolarisProvider i18n={enTranslations}>
          <App />
        </PolarisProvider>
      </AppBridgeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
