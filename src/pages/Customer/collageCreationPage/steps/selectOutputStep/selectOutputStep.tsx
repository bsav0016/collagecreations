import React, { useEffect, useState } from "react";
import { CollageCreationType } from "../../enums/collageCreationType";
import ImageUpload from "../../../../../components/imageUpload/imageUpload";
import heart from '../../../../../assets/symbols/Heart.jpg';
import paw from '../../../../../assets/symbols/Paw.jpg';
import rings from '../../../../../assets/symbols/Rings.jpg';
import flower from '../../../../../assets/symbols/Flower.jpg';
import { CollageCreationStep } from "../../enums/collageCreationStep";
import GeneralButton from "../../../../../components/generalButton/generalButton";
import { SymbolOption } from "../../interfaces/SymbolOption";
import TextInput from "../../../../../components/textInput/textInput";
import Checkbox from "../../../../../components/checkbox/checkbox";
import { CropCoordinate } from "../../interfaces/CropCoordinate";
import { CropArea } from "../../interfaces/CropArea";
import usePreventScroll from "../../../../../hooks/preventScroll";
import CustomCropper from "../../../../../components/customCropper/customCropper";
import LoadingScreen from "../../../../../components/loadingScreen/loadingScreen";
import CropperButton from "../../../../../components/cropperButton/cropperButton";
import { Check, RotateCw } from "lucide-react";
import { getCroppedImg, rotateImage } from "../../../../../utils/modifyImage";
import { useConstants } from "../../../../../context/constantsContext";
import { toastRef } from "../../../../../context/toastContext/toastContext";
import { OutputSize } from "../../enums/OutputSize";

interface SelectOutputStepProps {
    setCurrentStep: (newStep: CollageCreationStep) => void;
    type: CollageCreationType;
    outputSize: OutputSize;
    setMainImage: (newMainImage: string | null) => void;
    setOutputText: (newText: string) => void;
    setOutputSymbol: (newSymbol: SymbolOption | null) => void;
    /** What is already chosen (from an example the visitor started from, or an earlier visit): shown filled in. */
    outputText?: string;
    outputSymbol?: SymbolOption | null;
}

export function SelectOutputStep({
    setCurrentStep,
    type,
    outputSize,
    setMainImage,
    setOutputText,
    setOutputSymbol,
    outputText = "",
    outputSymbol = null,
}: SelectOutputStepProps) {
    //This section is strictly for the cropper
    const { constants } = useConstants();

    const preparingImage = "Preparing image...";

    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [crop, setCrop] = useState<CropCoordinate>({x: 0, y: 0});
    const [cropArea, setCropArea] = useState<CropArea>({x: 0, y: 0, width: 0, height: 0})
    const [zoom, setZoom] = useState<number>(1);
    const [cropperVisible, setCropperVisible] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);
    const [loadingMessage, setLoadingMessage] = useState<string>(preparingImage);

    usePreventScroll(cropperVisible);

    const rotate = async () => {
        setCropperVisible(false);
        setLoadingMessage("Rotating image...");
        const newURL = await rotateImage(selectedImage);
        setSelectedImage(newURL);
        setCropperVisible(true);
        setLoadingMessage(preparingImage);
    }

    const cropMainImage = async () => {
        if (!constants || !constants.PPI) {
            toastRef.current?.('Could not get constants');
            return;
        }
        setCropperVisible(false);
        const croppedImage = await getCroppedImg(selectedImage, cropArea);
        const file = new File([croppedImage], 'image.png', { type: croppedImage.type });
        const croppedImageUrl = URL.createObjectURL(file);
        setTempImage(croppedImageUrl);
        setDisplayConfirmImage(true);
        setLoading(false);
        setCropperVisible(false);
    }
    
    const confirmCancelCrop = () => {
        toastRef.current?.("Are you sure you want to cancel cropping this image?", 
            "info", 
            async () => {
            handleCancelCrop();
        });
    }

    const handleCancelCrop = () => {
        setTempImage(null);
        setLoading(false);
        setCropperVisible(false);
    }

    const mapAspectRatio = (outputSize: OutputSize): number => {
        switch (outputSize) {
            case OutputSize.x18x12, OutputSize.x36x24:
                return 1.5;
            case OutputSize.x12x18, OutputSize.x24x36:
                return 2 / 3;
            default:
                return 1;
        }
    };

    //Begin code for remainder of the component
    const [tempImage, setTempImage] = useState<string | null>(null);
    const [cropImage, setCropImage] = useState<boolean>(false);
    const [text, setText] = useState<string>('');
    const [selectedSymbol, setSelectedSymbol] = useState<SymbolOption | null>(null);
    const [displayConfirmImage, setDisplayConfirmImage] = useState<boolean>(false);
    const [displayConfirmSymbol, setDisplayConfirmSymbol] = useState<boolean>(false);

    // The wizard loads its saved choices a moment after this step appears, so fill them in when they arrive (never over what was typed).
    useEffect(() => {
        if (type === CollageCreationType.Text && outputText && !text) setText(outputText);
    }, [outputText, type]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (type === CollageCreationType.Symbol && outputSymbol && outputSymbol.image && !selectedSymbol) {
            setSelectedSymbol(outputSymbol);
            setDisplayConfirmSymbol(true);
        }
    }, [outputSymbol, type]); // eslint-disable-line react-hooks/exhaustive-deps

    const chooseYourOwn: SymbolOption = {
        text: "Choose your own", image: null
    }

    const availableSymbols: SymbolOption[] = [
        { text: 'Heart', image: heart },
        { text: 'Paw', image: paw },
        { text: 'Rings', image: rings},
        { text: 'Flower', image: flower},
        chooseYourOwn
    ]

    const handleMainImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return;
        const imageUrl = URL.createObjectURL(file);
        e.target.value = "";
        if (cropImage) {
            setSelectedImage(imageUrl)
            setLoading(true);
            setCropperVisible(true);
        }
        else {
            setLoading(true);
            setTempImage(imageUrl);
            setLoading(false);
        }
        setDisplayConfirmImage(true);
    }

    const handleChangeCropImage = (e: React.ChangeEvent<HTMLInputElement>) => {
        setCropImage(e.target.checked);
    }

    const confirmImageSelection = () => {
        if (!tempImage) {
            console.error("Image not provided");
            return;
        }
        setOutputSymbol(chooseYourOwn);
        setMainImage(tempImage);
        if (type === CollageCreationType.Image) {
            setCurrentStep(CollageCreationStep.SelectImagesStep);
        } else {
            setCurrentStep(CollageCreationStep.SelectSmallSizeStep);
        }
    }

    const cancelImageSelection = () => {
        setTempImage(null);
        setDisplayConfirmImage(false);
    }

    const completedText = () => {
        setOutputText(text);
        setCurrentStep(CollageCreationStep.SelectSmallSizeStep);
    }

    const handleSymbolChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const symbolText = event.target.value;
        const symbol = availableSymbols.find(s => s.text === symbolText);
        if (symbol) {
            setSelectedSymbol(symbol);
            if (symbol.text !== chooseYourOwn.text) {
                setDisplayConfirmSymbol(true);
            } else {
                setDisplayConfirmSymbol(false);
            }
        }
    };

    const confirmSymbolSelection = () => {
        if (!selectedSymbol) {
            console.error("Symbol not provided");
            return;
        }
        setOutputSymbol(selectedSymbol);
        setCurrentStep(CollageCreationStep.SelectSmallSizeStep);
    }

    const cancelSymbolSelection = () => {
        setSelectedSymbol(null);
        setDisplayConfirmSymbol(false);
    }

    const handleTextChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setText(event.target.value);
    };

    return (
        <div className="flex flex-col justify-center">
            {type === CollageCreationType.Text ? (
                <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto px-4">
                    <TextInput
                        maxWidth="100%"
                        value={text}
                        placeholder={"Type a word or a name"}
                        ariaLabel={"The word or name for your collage"}
                        onChange={handleTextChange}
                    />
                    <GeneralButton text={"Next Step"} onClick={completedText} />
                </div>
            ) : type === CollageCreationType.Symbol ? (
                <div>
                    <div className="flex justify-center">
                        <select 
                            id="symbolSelect" 
                            value={selectedSymbol?.text ?? ""}
                            onChange={handleSymbolChange}
                            className="px-4 py-3 text-lg border-2 border-border rounded-lg bg-background text-foreground cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary min-w-[250px]"
                        >
                            <option value="">--Select a symbol--</option>
                            {availableSymbols.map((symbol) => (
                                <option key={symbol.text} value={symbol.text}>
                                    {symbol.text}
                                </option>
                            ))}
                        </select>
                    </div>
                    {displayConfirmSymbol && (
                        <div className="flex flex-col items-center">
                            <div>
                                Confirm symbol?
                            </div>
                            <div className="flex flex-row gap-2.5 justify-center">
                                <GeneralButton text="Yes" onClick={confirmSymbolSelection} variant="confirm" />
                                <GeneralButton text="No" onClick={cancelSymbolSelection} variant="ghost" />
                            </div>
                        </div>
                    )}
                    {(selectedSymbol && selectedSymbol.text !== chooseYourOwn.text) && (
                        <div className="flex justify-center items-center">
                            <img src={selectedSymbol.image} className="w-[40%] max-md:w-[75%]" alt={selectedSymbol.text} />
                        </div>
                    )}
                </div>
            ) : (
                <></>
            )}

            {(type === CollageCreationType.Image || 
                (type === CollageCreationType.Symbol && 
                    selectedSymbol && selectedSymbol.text === chooseYourOwn.text)) && (
                <div>
                    {loading ? (
                        <div>
                            <div className="fixed top-0 left-0 w-full h-full z-[1000] flex justify-center items-center">
                                <LoadingScreen message={loadingMessage} />
                            </div>
                            {cropperVisible && selectedImage &&
                                <CustomCropper
                                    selectedImage={selectedImage}
                                    crop={crop}
                                    setCrop={setCrop}
                                    zoom={zoom}
                                    setZoom={setZoom}
                                    setCropArea={setCropArea}
                                    aspect={mapAspectRatio(outputSize)}
                                    title="Crop your image"
                                    hint="Drag the photo to position it. Use the slider to zoom."
                                    onCancel={confirmCancelCrop}
                                    actions={
                                        <>
                                            <CropperButton
                                                onClick={rotate}
                                                text="Rotate"
                                                icon={<RotateCw className="h-4 w-4" />}
                                            />
                                            <CropperButton
                                                onClick={cropMainImage}
                                                text="Finish"
                                                icon={<Check className="h-4 w-4" />}
                                                variant="primary"
                                            />
                                        </>
                                    }
                                />
                            }
                        </div>
                    ) : (
                        <>
                            <div className="m-5">
                                <div className="flex flex-row justify-center items-center gap-1.5">
                                    <Checkbox
                                        id="Crop image"
                                        checked={cropImage}
                                        onChange={handleChangeCropImage}
                                        disabled={false}
                                        checkboxSize={20}
                                    />
                                    <p className="text-[22px] p-0 m-0">Crop Image</p>
                                </div>
                                <p className="text-[22px] p-0 m-0">
                                    (If unselected, the image will instead be resized to the correct aspect ratio)
                                </p>
                            </div>
                            <ImageUpload
                                id="main-image-upload"
                                title="Choose Main Image"
                                onChange={handleMainImageChange}
                            />
                            {displayConfirmImage && (
                                <div className="flex flex-col items-center">
                                    <div>
                                        Confirm image?
                                    </div>
                                    <div className="flex flex-row gap-2.5 justify-center">
                                        <GeneralButton text="Yes" onClick={confirmImageSelection} variant="confirm" />
                                        <GeneralButton text="No" onClick={cancelImageSelection} variant="ghost" />
                                    </div>
                                </div>
                            )}
                            {tempImage && (
                                <div className="w-[40%] max-md:w-[75%] mx-auto">
                                    <img src={tempImage} 
                                        alt="Main Image" 
                                        className="w-full" 
                                        style={{ aspectRatio: mapAspectRatio(outputSize) }}
                                    />
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    )
}