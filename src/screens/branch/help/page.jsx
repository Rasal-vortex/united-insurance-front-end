import { MaterialSymbol } from "@/components/ui/material-icons";
export const HelpPage = ({ onNavigate }) => {
  return (
    <div className="px-4 py-5 lg:px-8 flex flex-col gap-4 w-full max-w-[1200px] mx-auto">
      <div>
        <div className="flex items-center gap-1 text-[#5c7481] text-[11px] uppercase tracking-wider font-semibold">
          <span className="hover:text-[#183d50] cursor-pointer" onClick={() => onNavigate("/branch/policies")}>
            Home
          </span>
          <MaterialSymbol className="text-[13px]">chevron_right</MaterialSymbol>
          <span className="text-[#183d50] font-bold">Help & Support</span>
        </div>
        <h1 className="text-2xl font-bold text-[#183d50] tracking-tight mt-1">Enterprise Operator Documentation</h1>
        <p className="text-xs text-[#5c7481]">Operational handbook for underwriters, adjusters, and branch directors.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#e4edf2] shadow-xs">
          <div className="flex items-center gap-2 text-[#183d50]">
            <MaterialSymbol className="text-[#075778]">verified_user</MaterialSymbol>
            <h2 className="text-sm font-bold">Policy Lifecycle Workflow</h2>
          </div>
          <p className="text-xs text-[#5c7481] mt-2 leading-relaxed">
            Policy creation triggers automatic renewal schedule generation and real-time ledger audit entries. Use the Policies tab to filter by underwriter and monitor 30-day expiration urgency.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#e4edf2] shadow-xs">
          <div className="flex items-center gap-2 text-[#183d50]">
            <MaterialSymbol className="text-[#075778]">health_and_safety</MaterialSymbol>
            <h2 className="text-sm font-bold">Claims Adjudication Tiers</h2>
          </div>
          <p className="text-xs text-[#5c7481] mt-2 leading-relaxed">
            FastTrack claims (Tier 1) are approved within 24–48 hours upon deductible confirmation. Higher tiers require lead adjuster appraisal before wire disbursement authorization.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#e4edf2] shadow-xs">
          <div className="flex items-center gap-2 text-[#183d50]">
            <MaterialSymbol className="text-[#075778]">corporate_fare</MaterialSymbol>
            <h2 className="text-sm font-bold">Branch Provisioning (Admin Only)</h2>
          </div>
          <p className="text-xs text-[#5c7481] mt-2 leading-relaxed">
            Only authenticated Administrators can provision new branch entities via POST /api/branches. Branch managers must subsequently authenticate individually with their issued credentials.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#e4edf2] shadow-xs">
          <div className="flex items-center gap-2 text-[#183d50]">
            <MaterialSymbol className="text-[#075778]">folder_open</MaterialSymbol>
            <h2 className="text-sm font-bold">Document Vault Governance</h2>
          </div>
          <p className="text-xs text-[#5c7481] mt-2 leading-relaxed">
            All document uploads accept PDF, PNG, and JPEG files up to 5 MB and must be linked to a customer, policy, or claim. Content is streamed securely via authenticated endpoints.
          </p>
        </div>
      </div>
    </div>
  );
};
