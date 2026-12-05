import React from 'react';
import NavBar from '../../../layout/navBars/navBar';
import Footer from '../../../layout/footer/footer';
import ImageCollageTips from './components/imageCollageTips';
import TextCollageTips from './components/textCollageTips';
import SymbolCollageTips from './components/symbolCollageTips';
import imageCollage from "../../../assets/exampleImageCollage-1000.webp";
import textCollage from "../../../assets/exampleTextCollage-1000.webp";
import symbolCollage from "../../../assets/exampleSymbolCollage-1000.webp";
import { CollageCreationType } from "../collageCreationPage/enums/collageCreationType";
import { CollageTypeCard } from "../../../components/collageTypeCard/collageTypeCard";


function Tips(): React.ReactElement {
  return (
    <div>
      <NavBar />
      <div className="text-center py-5">
        <h1 className="text-4xl font-bold m-0 p-0">Helpful Tips</h1>
        
        <section className="flex flex-col md:flex-row flex-wrap gap-6 justify-center items-stretch mt-8 px-4">
          <h2 className="sr-only">Tips for each kind of collage</h2>
          <CollageTypeCard
            title="Tips for words"
            description="A word or a name made of your photos"
            buttonText="Start with words"
            type={CollageCreationType.Text}
            image={textCollage}
            imageAlt="Example of text-based mosaic"
          >
            <TextCollageTips />
          </CollageTypeCard>

          <CollageTypeCard
            title="Tips for a symbol"
            description="A heart, a flower, a paw print"
            buttonText="Start with a symbol"
            type={CollageCreationType.Symbol}
            image={symbolCollage}
            imageAlt="Example of symbol-based mosaic"
          >
            <SymbolCollageTips />
          </CollageTypeCard>

          <CollageTypeCard
            title="Tips for a photo"
            description="One favorite picture, made of your others"
            buttonText="Start with a photo"
            type={CollageCreationType.Image}
            image={imageCollage}
            imageAlt="Example of custom image mosaic"
          >
            <ImageCollageTips />
          </CollageTypeCard>
        </section>
      </div>
      <Footer />
    </div>
  );
}

export default Tips;
