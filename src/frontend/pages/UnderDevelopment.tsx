import { useNavigate } from "react-router-dom";
import { Construction, ArrowLeft } from "lucide-react";
import { WireBox, WireButton } from "@/components/wireframe";
import { PageLayout } from "@/components/PageLayout";

const UnderDevelopment = () => {
    const navigate = useNavigate();
    return (
        <PageLayout code="P-14" title="Feature Under Development" showFooter={false} maxWidth="max-w-xl">
          <WireBox dashed={false} className="text-center py-12">
              <Construction className="w-12 h-12 mx-auto text-gold mb-4" />
              <p className="text-muted-foreground text-sm font-body">This feature is currently being built.</p>
          </WireBox>

          <div className="flex justify-center">
            <WireButton onClick={() => navigate(-1 as any)} className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" /> Go Back
            </WireButton>
          </div>
        </PageLayout>
    );
};

export default UnderDevelopment;
