import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { CollageCreationStep } from "./enums/collageCreationStep";
import { CollageCreationType } from "./enums/collageCreationType";
import { stepSubtitle, stepTitle } from "./stepWording";

const STEPS = Object.values(CollageCreationStep);
const TYPES = [CollageCreationType.Text, CollageCreationType.Symbol, CollageCreationType.Image];

describe("what each step says", () => {
    it("every step tells the customer what to do, for every kind of collage", () => {
        for (const step of STEPS) for (const type of TYPES) {
            expect(stepTitle(step, type), `${step}/${type} title`).toBeTruthy();
            expect(stepSubtitle(step, type), `${step}/${type} subtitle`).toBeTruthy();
        }
    });

    it("uses no builder jargon: no 'output', no 'small image', no slash headings, no 'Final Step'", () => {
        for (const step of STEPS) for (const type of TYPES) {
            const text = `${stepTitle(step, type)} ${stepSubtitle(step, type)}`;
            expect(text, `${step}/${type}`).not.toMatch(/output|small image|select small|light \/ dark|final step|width x height|server/i);
        }
    });

    it("the headings are questions or plain instructions a customer would use", () => {
        expect(stepTitle(CollageCreationStep.SelectTypeStep, CollageCreationType.Text)).toBe("What should your collage show?");
        expect(stepTitle(CollageCreationStep.SelectOutputSizeStep, CollageCreationType.Text)).toBe("How big should it be?");
        expect(stepTitle(CollageCreationStep.SelectSmallSizeStep, CollageCreationType.Text)).toBe("How big should each little photo be?");
        expect(stepTitle(CollageCreationStep.SelectImagesStep, CollageCreationType.Text)).toBe("Add your photos");
        expect(stepTitle(CollageCreationStep.CreateCollageStep, CollageCreationType.Text)).toBe("Making your collage");
    });

    it("the step that asks for the content says what is wanted for that kind of collage", () => {
        const at = (type: CollageCreationType) => [stepTitle(CollageCreationStep.SelectOutputStep, type), stepSubtitle(CollageCreationStep.SelectOutputStep, type)];
        expect(at(CollageCreationType.Text)[0]).toBe("What should it say?");
        expect(at(CollageCreationType.Symbol)[0]).toBe("Pick your symbol");
        expect(at(CollageCreationType.Image)[0]).toBe("Choose your main photo");
        expect(new Set(TYPES.map((t) => at(t)[1])).size).toBe(TYPES.length);        // a different explanation for each
    });

    it("the preview step says to tap (a phone has no click or hover), and the wait step asks people to stay", () => {
        expect(stepSubtitle(CollageCreationStep.PreviewStep, CollageCreationType.Text)).toMatch(/\bTap\b/);
        expect(stepSubtitle(CollageCreationStep.PreviewStep, CollageCreationType.Text)).not.toMatch(/\bclick\b/i);
        expect(stepSubtitle(CollageCreationStep.CreateCollageStep, CollageCreationType.Text)).toMatch(/keep this page open/);
    });

    it("the end-to-end test looks for the heading the size step really shows", () => {
        const helper = fs.readFileSync(path.join(process.cwd(), "e2e", "helpers", "wizard.ts"), "utf8");
        expect(helper).toContain(`name: '${stepTitle(CollageCreationStep.SelectOutputSizeStep, CollageCreationType.Text)}'`);
    });

    it("the page takes its headings from here", () => {
        const page = fs.readFileSync(path.join(process.cwd(), "src", "pages", "Customer", "collageCreationPage", "collageCreationPage.tsx"), "utf8");
        expect(page).toContain("stepTitle(currentStep, type)");
        expect(page).toContain("stepSubtitle(currentStep, type)");
        expect(page).not.toMatch(/Select Output|Select Small Image|Final Step/);
    });
});
