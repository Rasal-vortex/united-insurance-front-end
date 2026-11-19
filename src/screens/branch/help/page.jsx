export const HelpPage = ({ onNavigate }) => {
  return (
    <div className="px-4 py-5 lg:px-8 flex flex-col gap-4 w-full max-w-[1200px] mx-auto">


      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#f0eef3] shadow-xs">
          <div className="flex items-center gap-2 text-[#2f2c35]">
            <span className="material-symbols-outlined text-[#7054a5]">verified_user</span>
            <h2 className="text-sm font-bold">Policy Lifecycle Workflow</h2>
          </div>
          <p className="text-xs text-[#716d78] mt-2 leading-relaxed">
            Policy creation triggers automatic renewal schedule generation and real-time ledger audit entries. Use the Policies tab to filter by underwriter and monitor 30-day expiration urgency.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#f0eef3] shadow-xs">
          <div className="flex items-center gap-2 text-[#2f2c35]">
            <span className="material-symbols-outlined text-[#7054a5]">corporate_fare</span>
            <h2 className="text-sm font-bold">Branch Provisioning (Admin Only)</h2>
          </div>
          <p className="text-xs text-[#716d78] mt-2 leading-relaxed">
            Only authenticated Administrators can provision new branch entities via POST /api/branches. Branch managers must subsequently authenticate individually with their issued credentials.
          </p>
        </div>

      </div>
    </div>
  );
};
