import React from "react";

const SymbolCollageTips: React.FC = () => {
    const tips = [
        "Simple shapes work best. A heart or a paw print makes a clearer picture than a detailed one.",
        "The more photos you add, the more variety you get, but the longer your collage takes to make.",
        "Decide how large the small pictures should be (Step 3) before you add your photos. If you change it afterwards, the photos you added are removed and you will need to add them again."
    ];

    return (
        <ol className="text-left space-y-3 list-decimal pl-6">
            {tips.map((tip, index) => (
                <li key={index} className="text-lg">{tip}</li>
            ))}
        </ol>
    );
};

export default SymbolCollageTips;
