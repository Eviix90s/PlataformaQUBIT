import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";

// El HTML del servidor sale con `light` (tema claro por defecto).
beforeEach(() => {
  document.documentElement.classList.add("light");
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.classList.remove("light");
  delete document.documentElement.dataset.texto;
});
