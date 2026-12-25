import { expect, it } from "vitest";
import { appColor } from "./integrations";

it("colours an app under each of its names, and leaves the rest neutral", () => {
  for (const id of ["whatsapp", "whatsapp-business", "linq-whatsapp"]) {
    expect(appColor(id).style).toMatchObject({ "--app-color": "#25d366", "--app-on-color": "#000000", "--app-plate": "#ffffff" });
  }
  expect(appColor("gmail").style).toMatchObject({ "--app-color": "#1a73e8", "--app-on-color": "#ffffff" });
  expect(appColor("github")).toEqual({ "data-app-color": "ink" });
  expect(appColor("zoom")).toEqual({ "data-app-color": "none" });
});
