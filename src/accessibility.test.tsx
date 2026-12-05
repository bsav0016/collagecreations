import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { render } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import Home from "./pages/Customer/home/home";
import { StartCollectionPage } from "./pages/Customer/collect/startCollectionPage";
import { PhotographersPage } from "./pages/Customer/photographers/photographersPage";
import { SelectTypeStep } from "./pages/Customer/collageCreationPage/steps/selectTypeStep/selectTypeStep";
import Tips from "./pages/Customer/tips/tips";
import Support from "./pages/Customer/support";
import ExamplesPage from "./pages/Customer/examples/examplesPage";
import { GiftsHubPage } from "./pages/Customer/gifts/giftPage";
import NavBar from "./layout/navBars/navBar";
import Footer from "./layout/footer/footer";
import { CollageCreationType } from "./pages/Customer/collageCreationPage/enums/collageCreationType";

// An automated check (axe-core, the engine behind most accessibility scanners) of the pages most visitors see:
// missing names, bad headings, wrong roles, labels, duplicate ids and so on. Colour contrast needs a real browser
// (jsdom has no layout), so that is covered by themeContrast.test.ts and the browser checks instead.
vi.mock("./context/customerAuthContext", () => ({ useCustomerAuth: () => ({ customerToken: null, customerEmail: "", signOut: vi.fn() }) }));
vi.mock("./pages/Customer/collageCreationPage/presets", async (original) => ({ ...(await original<typeof import("./pages/Customer/collageCreationPage/presets")>()), useStartFromPreset: () => vi.fn() }));
vi.mock("./utils/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("./components/seasonBanner/seasonBanner", () => ({ SeasonBanner: () => null }));
vi.mock("./context/databaseContext", () => ({ useLocalDatabase: () => ({ setVariable: vi.fn(), loadVariable: vi.fn(), deleteVariable: vi.fn() }) }));
vi.mock("./services/collectionService", async (original) => ({ ...(await original<typeof import("./services/collectionService")>()), createCollection: vi.fn(), recoverCollections: vi.fn() }));

async function violations(ui: React.ReactElement) {
    const { container } = render(
        <HelmetProvider><MemoryRouter>{ui}</MemoryRouter></HelmetProvider>,
    );
    const result = await axe.run(container, {
        rules: { "color-contrast": { enabled: false }, region: { enabled: false } },   // region: a fragment of a page is not a whole page
    });
    return result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")})`);
}

const pages: [string, React.ReactElement][] = [
    ["the home page", <Home />],
    ["the group collage page", <StartCollectionPage />],
    ["the photographers page", <PhotographersPage />],
    ["the first step of the builder", <SelectTypeStep setCurrentStep={vi.fn()} setType={vi.fn()} dbUtils={{ storeType: vi.fn() } as never} defaultType={CollageCreationType.Image} />],
    ["the tips page", <Tips />],
    ["the support page", <Support isCustomOrder={false} />],
    ["the examples page", <ExamplesPage />],
    ["the gift ideas page", <GiftsHubPage />],
    ["the header and footer", <><NavBar /><Footer /></>],
];

describe("automated accessibility check (axe-core)", () => {
    it.each(pages)("%s has no accessibility violations", async (_name, ui) => {
        expect(await violations(ui)).toEqual([]);
    });

    it("really does catch a problem (an unnamed button, an image without text)", async () => {
        const found = await violations(<main><h1>Test</h1><button /><img src="/x.png" /></main>);
        expect(found.join("\n")).toMatch(/button-name/);
        expect(found.join("\n")).toMatch(/image-alt/);
    });
});
