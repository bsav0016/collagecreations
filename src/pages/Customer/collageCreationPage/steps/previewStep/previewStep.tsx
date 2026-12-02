import { CollageCreationStep } from "../../enums/collageCreationStep";
import GeneralButton from "../../../../../components/generalButton/generalButton";
import { SamplePreview } from "../../../../../components/samplePreview/samplePreview";
import type { SampleChoice } from "../../../../../services/sampleCollage";

interface PreviewStepProps {
    setCurrentStep: (newStep: CollageCreationStep) => void;
    lightDarkArray: boolean[][];
    setLightDarkArray: (newArray: boolean[][]) => void;
    /** What the visitor chose so far, for "See it with sample photos". */
    choice: SampleChoice;
}

export function PreviewStep({
    setCurrentStep,
    lightDarkArray,
    setLightDarkArray,
    choice,
}: PreviewStepProps) {
    const updateLightDarkArray = (i: number, j: number) => {
        const updatedArray = 
            lightDarkArray.map((lightDarkRow, i2) => (
                lightDarkRow.map((lightDarkCell, j2) => (
                    (i === i2 && j === j2) ? !lightDarkCell : lightDarkCell
                ))
            ));
        setLightDarkArray(updatedArray);
    }

    const confirmPreview = () => {
        setCurrentStep(CollageCreationStep.SelectImagesStep);
    }

    const invertAll = () => {
        const invertedArray = lightDarkArray.map((row) =>
            row.map((cell) => !cell)
        );
        setLightDarkArray(invertedArray);
    }

    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    const maxSize = Math.min(screenWidth, screenHeight) * 0.9
    const cols = lightDarkArray[0]?.length || 1;
    const calculatedSize = (maxSize) / cols;
    const boxSize = Math.floor(calculatedSize);

    return (
        <div>
            <div className="flex w-auto flex-wrap justify-center gap-4">
                <GeneralButton text={"Invert"} onClick={invertAll} variant="ghost" />
                <SamplePreview choice={choice} onContinue={confirmPreview} />
                <GeneralButton text={"Confirm Preview"} onClick={confirmPreview} variant="primary" />
            </div>
            <div className="flex flex-col items-center gap-0">
                {lightDarkArray.map((lightDarkRow, i) => (
                    <div className="flex gap-0 m-0 p-0" key={i}>
                        {lightDarkRow.map((lightDarkCell, j) => (
                            <button
                                key={j}
                                style={{
                                    backgroundColor: lightDarkCell ? 'white' : 'black',
                                    padding: 0,
                                    margin: 0,
                                    width: `${boxSize}px`,
                                    height: `${boxSize}px`,
                                    border: '1px solid rgba(156, 163, 175, 0.3)',
                                }}
                                onClick={() => updateLightDarkArray(i, j)}
                            />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}
