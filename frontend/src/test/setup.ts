import "@testing-library/jest-dom/vitest";
import { createElement } from "react";
import type { MemoryRouterProps } from "react-router-dom";

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();

  return {
    ...actual,
    MemoryRouter: (props: MemoryRouterProps) => createElement(actual.MemoryRouter, {
      ...props,
      future: {
        ...props.future,
        v7_relativeSplatPath: true,
        v7_startTransition: true,
      },
    }),
  };
});
