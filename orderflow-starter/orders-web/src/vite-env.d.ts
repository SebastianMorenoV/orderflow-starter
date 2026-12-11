/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base de orders-api. Vacío (por defecto) = rutas relativas vía proxy de Vite. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
