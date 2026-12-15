import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Home from '../pages/Customer/home/home';
import Support from '../pages/Customer/support';
import Preview from '../pages/Customer/preview/preview';
import Order from '../pages/Customer/order';
import BillingPage from '../pages/Customer/billingPage/billingPage';
import Download from '../pages/Customer/download/download';
import Confirmation from '../pages/Customer/confirmation';
import MessageConfirmation from '../pages/Customer/messageConfirmation';
import RegularImageOrder from '../pages/Customer/regularImageOrder/regularImageOrder';
import Tips from '../pages/Customer/tips/tips';
import Settings from '../pages/Customer/settings/settings';
import NotFound from '../pages/NotFound/notFound';
import { CollageCreation } from '../pages/Customer/collageCreationPage/collageCreationPage';
import DownloadAccess from '../pages/Customer/downloadAccess/downloadAccess';
import SavedCollage from '../pages/Customer/savedCollage/savedCollage';
import SignIn from '../pages/Customer/signIn/signIn';
import MyOrders from '../pages/Customer/myOrders/myOrders';
import TermsOfService from '../pages/Customer/legal/termsOfService';
import PrivacyPolicy from '../pages/Customer/legal/privacyPolicy';
import RefundPolicy from '../pages/Customer/legal/refundPolicy';
import { GiftsHubPage, OccasionPage } from '../pages/Customer/gifts/giftPage';
import { OCCASIONS } from '../pages/Customer/gifts/occasions';
import ExamplesPage from '../pages/Customer/examples/examplesPage';
import { StartCollectionPage } from '../pages/Customer/collect/startCollectionPage';
import { PhotographersPage } from '../pages/Customer/photographers/photographersPage';
import { PartnerLinkPage } from '../pages/Customer/photographers/partnerLinkPage';
import { CollectLandingPage } from '../pages/Customer/collect/collectLandingPage';
import { COLLECT_LANDINGS } from '../pages/Customer/collect/landings';
import { JoinCollectionPage } from '../pages/Customer/collect/joinCollectionPage';
import { ManageCollectionPage } from '../pages/Customer/collect/manageCollectionPage';
import { WallPage } from '../pages/Customer/collect/wall/wallPage';

const CustomerRoutes: React.FC = () => (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="collage" element={<Home />} />
    <Route path="collage/:step" element={<CollageCreation isAdmin={false} />} />
    <Route path="support" element={<Support isCustomOrder={false} />} />
    <Route path="custom-order" element={<Support isCustomOrder={true} />} />
    <Route path="preview" element={<Preview isAdmin={false} />} />
    <Route path="order" element={<Order />} />
    <Route path="billing-page" element={<BillingPage />} />
    <Route path="confirmation" element={<Confirmation />} />
    <Route path="message-confirmation" element={<MessageConfirmation />} />
    <Route path="download" element={<Download />} />
    <Route path="regular-image-order" element={<RegularImageOrder />} />
    <Route path="tips" element={<Tips />} />
    <Route path="examples" element={<ExamplesPage />} />
    <Route path="collect" element={<StartCollectionPage />} />
    <Route path="photographers" element={<PhotographersPage />} />
    <Route path="p/:code" element={<PartnerLinkPage />} />
    {COLLECT_LANDINGS.map((landing) => (
      <Route key={landing.path} path={landing.path} element={<CollectLandingPage landing={landing} />} />
    ))}
    <Route path="collect/join/:token" element={<JoinCollectionPage />} />
    <Route path="collect/manage/:token" element={<ManageCollectionPage />} />
    <Route path="collect/wall/:token" element={<WallPage />} />
    <Route path="gifts" element={<GiftsHubPage />} />
    {OCCASIONS.map((occasion) => (
      <Route key={occasion.path} path={occasion.path} element={<OccasionPage occasion={occasion} />} />
    ))}
    <Route path="settings" element={<Settings />} />
    <Route path="download-access/:token" element={<DownloadAccess />} />
    <Route path="saved-collage/:id" element={<SavedCollage />} />
    <Route path="sign-in" element={<SignIn />} />
    <Route path="my-orders" element={<MyOrders />} />
    <Route path="terms" element={<TermsOfService />} />
    <Route path="privacy" element={<PrivacyPolicy />} />
    <Route path="refund-policy" element={<RefundPolicy />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default CustomerRoutes;
