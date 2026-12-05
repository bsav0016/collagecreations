import React from "react";

const ImageCollageTips: React.FC = () => {
    const tips = [
        "Pick a main photo with clear, simple subjects, so the detail still shows when it is made of small pictures.",
        "Use 35 to 100 of your own photos. With too few the detail is lost, and with too many it takes a long time to make.",
        "Mix light and dark photos. If they are all light or all dark, the main photo will not show up well.",
        "Choose your size before you pick the main photo. If you change the size afterwards, you will need to upload the main photo again."
    ];

    return (
        <ol className="text-left space-y-3 list-decimal pl-6">
            {tips.map((tip, index) => (
                <li key={index} className="text-lg">{tip}</li>
            ))}
        </ol>
    );
};

export default ImageCollageTips;
