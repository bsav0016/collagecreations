import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../ui/card";
import GeneralButton from "../generalButton/generalButton";
import { useLocalDatabase } from "../../context/databaseContext";
import { databaseUtils } from "../../pages/Customer/collageCreationPage/databaseUtils";
import { CollageCreationType } from "../../pages/Customer/collageCreationPage/enums/collageCreationType";
import { CollageCreationStep } from "../../pages/Customer/collageCreationPage/enums/collageCreationStep";

interface CollageTypeCardProps {
  title: string;
  description: string;
  type: CollageCreationType;
  image: string;
  imageAlt: string;
  /** The button's words; each card on a page should say something different. */
  buttonText?: string;
  children?: React.ReactNode;
}

export function CollageTypeCard({
  title,
  description,
  type,
  image,
  imageAlt,
  buttonText = "Get Started",
  children,
}: CollageTypeCardProps) {
  const navigate = useNavigate();
  const { setVariable, loadVariable } = useLocalDatabase();
  const dbUtils = databaseUtils(setVariable, loadVariable);

  const handleGetStarted = async () => {
    await dbUtils.storeType(type);
    navigate(`/collage/${CollageCreationStep.SelectOutputSizeStep}`);
  };

  return (
    <article className="flex w-full max-w-sm md:w-85">
      <Card className="w-full shadow-2xl border-2">
        <CardHeader className="text-center">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
          <div className="flex justify-center">
            <GeneralButton
              text={buttonText}
              onClick={handleGetStarted}
              variant="primary"
            />
          </div>
        </CardHeader>
        <CardContent>
          <img
            src={image}
            alt={imageAlt}
            className="w-full rounded-md mb-4"
          />
          {children}
        </CardContent>
      </Card>
    </article>
  );
}
