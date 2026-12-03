import React, { useState } from 'react';
import { Cloud, Copy, ExternalLink, GitBranch } from 'lucide-react';

interface GitDeployProps {
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
}

export default function GitDeploy({ triggerStatus }: GitDeployProps) {
  const [githubUsername, setGithubUsername] = useState('smetipslk');
  const [githubRepo, setGithubRepo] = useState('ceylon-organics-storefront');

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6">
        <div className="text-left space-y-1 border-b border-slate-100 pb-4">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Cloud className="w-4 h-4 text-indigo-600" /> Automated Deployment Pipeline
          </h4>
          <p className="text-xs text-slate-500">Enable direct integration by establishing a secure source code bridge between Git and your Cloudflare Pages hosting.</p>
        </div>

        {/* Customize GitHub Username & Repo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">GitHub Username</label>
            <input
              type="text"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="e.g. smetipslk"
              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:ring-1 focus:ring-indigo-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Repository Name</label>
            <input
              type="text"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value)}
              placeholder="e.g. ceylon-organics-storefront"
              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:ring-1 focus:ring-indigo-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Step-by-Step Code snippets block */}
        <div className="space-y-5 text-left">
          <p className="text-xs font-bold text-slate-700 font-sans">1. Initialize and Commit the Web Codebase Local Registry</p>
          <p className="text-xs text-slate-500 leading-normal font-sans">
            Open your local terminal in the project directory where the storefront application is saved, and execute the following commands to initialize Git and commit resources:
          </p>

          <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 font-mono text-[10px] text-indigo-300 relative select-all leading-normal">
            <button
              onClick={() => {
                const code = `git init\ngit add .\ngit commit -m "feat: initialize Ceylon Organics storefront from Central CMS export"\ngit remote add origin https://github.com/${githubUsername}/${githubRepo}.git\ngit branch -M main\ngit push -u origin main`;
                navigator.clipboard.writeText(code);
                triggerStatus('Commands copied to clipboard!', 'success');
              }}
              className="absolute right-3 top-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-[9px] font-bold px-2 py-1 rounded transition flex items-center gap-1 cursor-pointer font-sans"
            >
              <Copy className="w-3 h-3" /> Copy Snippet
            </button>
            <div className="text-slate-500"># Step 1: Initialize Git and make the initial catalog commit</div>
            <div>git init</div>
            <div>git add .</div>
            <div>git commit -m "feat: initialize Ceylon Organics storefront from Central CMS export"</div>
            <div className="text-slate-500 mt-2"># Step 2: Establish the remote connection origin to your GitHub</div>
            <div>git remote add origin <span className="text-emerald-400 font-bold">https://github.com/{githubUsername}/{githubRepo}.git</span></div>
            <div className="text-slate-500 mt-2"># Step 3: Shift branch to Main and push catalogs to secure Cloud hosting</div>
            <div>git branch -M main</div>
            <div>git push -u origin main</div>
          </div>

          <p className="text-xs font-bold text-slate-700 pt-3 border-t border-slate-100 font-sans">2. Bind Cloudflare Pages to your Repository</p>
          <div className="space-y-3 font-sans">
            <p className="text-xs text-slate-500 leading-normal">
              Once your code is successfully committed and published to GitHub, bind your hosting pipeline in the Cloudflare Dashboard:
            </p>
            <ul className="list-decimal list-inside text-xs text-slate-600 space-y-2 leading-relaxed pl-2">
              <li>Access your <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline font-bold flex inline-flex items-center gap-0.5">Cloudflare Dashboard <ExternalLink className="w-3 h-3" /></a> and navigate to <strong className="text-slate-800 font-extrabold">Workers & Pages</strong>.</li>
              <li>Click on <strong className="text-slate-800 font-extrabold">Create application</strong>, then click on the <strong className="text-slate-800 font-extrabold">Pages</strong> tab.</li>
              <li>Click <strong className="text-slate-800 font-extrabold">Connect to Git</strong>, sign into your GitHub account, and select the <strong className="text-slate-800 font-extrabold">{githubRepo}</strong> repository.</li>
              <li>Under <strong className="text-slate-800 font-extrabold">Build Settings</strong>, declare the project structure:
                <ul className="list-disc list-inside text-[11px] text-slate-500 pl-4 py-1 space-y-1">
                  <li>Framework Preset: <strong className="text-slate-700 font-extrabold">Vite / React</strong></li>
                  <li>Build Command: <code className="bg-slate-100 border px-1.5 py-0.5 rounded text-indigo-700 font-bold">npm run build</code></li>
                  <li>Build Output Directory: <code className="bg-slate-100 border px-1.5 py-0.5 rounded text-indigo-700 font-bold">dist</code></li>
                </ul>
              </li>
              <li>Click <strong className="text-slate-800 font-extrabold">Save and Deploy</strong>. Cloudflare will automatically trigger a production build.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
