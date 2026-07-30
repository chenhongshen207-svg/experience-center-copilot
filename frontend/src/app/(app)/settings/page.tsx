"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { fetchProfile, updateProfile, changePassword, type UserProfile } from "@/api/settings";
import { MOCK_PROFILE } from "@/api/mock-settings";

const ROLE_LABELS: Record<string, string> = {
  admin: "管理员",
  manager: "经理",
  sales: "销售顾问",
};

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-purple-50 text-purple-600",
  manager: "bg-blue-50 text-blue-600",
  sales: "bg-gray-100 text-gray-600",
};

interface ProfileSectionProps {
  profile: UserProfile;
  loading: boolean;
  onSaved: () => void;
}

function ProfileSection({ profile, loading, onSaved }: ProfileSectionProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setPhone(profile.phone || "");
  }, [profile]);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim() || null });
    } catch {
      // mock fallback
    }
    setSaving(false);
    setEditing(false);
    onSaved();
  };

  const handleCancel = () => {
    setName(profile.name);
    setPhone(profile.phone || "");
    setEditing(false);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-base font-semibold text-gray-900">个人信息</h3>
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="text-sm text-blue-500 hover:text-blue-600 font-medium"
          >
            编辑
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={handleCancel}
              className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !name.trim()}
              className="px-4 py-1.5 text-sm font-medium bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
            >
              {saving ? "保存中..." : "保存"}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {/* Avatar + name */}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-lg font-semibold shrink-0">
            {profile.name?.[0] || "?"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              {editing ? (
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="text-base font-semibold text-gray-900 border border-gray-200 rounded-lg px-2 py-1 outline-none focus:border-blue-400"
                />
              ) : (
                <span className="text-base font-semibold text-gray-900">{profile.name}</span>
              )}
              <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", ROLE_COLORS[profile.role])}>
                {ROLE_LABELS[profile.role] || profile.role}
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-0.5">工号：{profile.employee_id}</p>
          </div>
        </div>

        {/* Phone */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">手机号</label>
          {editing ? (
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="请输入手机号"
              maxLength={15}
              className="w-full max-w-xs px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-400"
            />
          ) : (
            <p className="text-sm text-gray-700">{profile.phone || "未设置"}</p>
          )}
        </div>

        {/* Meta info */}
        <div className="grid grid-cols-2 gap-4 pt-2">
          <div>
            <p className="text-xs text-gray-400">账号状态</p>
            <p className="text-sm text-gray-700">{profile.is_active ? "正常" : "已停用"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">最近登录</p>
            <p className="text-sm text-gray-700">{profile.last_login_at || "首次登录"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PasswordSection() {
  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleChange = async () => {
    setMsg(null);
    if (newPwd.length < 6) {
      setMsg({ type: "error", text: "新密码至少6个字符" });
      return;
    }
    if (newPwd !== confirmPwd) {
      setMsg({ type: "error", text: "两次输入的新密码不一致" });
      return;
    }
    setSaving(true);
    try {
      await changePassword({ old_password: oldPwd, new_password: newPwd });
      setMsg({ type: "success", text: "密码修改成功" });
      setOldPwd("");
      setNewPwd("");
      setConfirmPwd("");
    } catch {
      setMsg({ type: "error", text: "原密码错误，请重试" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <h3 className="text-base font-semibold text-gray-900 mb-5">修改密码</h3>
      <div className="space-y-4 max-w-sm">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">原密码</label>
          <input
            type="password"
            value={oldPwd}
            onChange={(e) => setOldPwd(e.target.value)}
            placeholder="请输入原密码"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-400"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">新密码</label>
          <input
            type="password"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
            placeholder="至少6个字符"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-400"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">确认新密码</label>
          <input
            type="password"
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
            placeholder="再次输入新密码"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-400"
          />
        </div>

        {msg && (
          <p className={cn("text-sm", msg.type === "success" ? "text-emerald-600" : "text-red-500")}>
            {msg.text}
          </p>
        )}

        <button
          onClick={handleChange}
          disabled={saving || !oldPwd || !newPwd || !confirmPwd}
          className="px-6 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {saving ? "修改中..." : "修改密码"}
        </button>
      </div>
    </div>
  );
}

function AboutSection() {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <h3 className="text-base font-semibold text-gray-900 mb-5">关于系统</h3>
      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">系统名称</span>
          <span className="text-gray-700">体验中心销售运营 Copilot</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">版本号</span>
          <span className="text-gray-700">v1.0.0</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">技术栈</span>
          <span className="text-gray-700">Next.js 16 + FastAPI + SQLite</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">前端端口</span>
          <span className="text-gray-700">localhost:3000</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">API 端口</span>
          <span className="text-gray-700">localhost:8000</span>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile>(MOCK_PROFILE);
  const [loading, setLoading] = useState(true);

  const loadProfile = async () => {
    try {
      const p = await fetchProfile();
      setProfile(p);
    } catch {
      setProfile(MOCK_PROFILE);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">设置</h1>
        <p className="text-sm text-gray-400 mt-0.5">个人信息、密码修改、系统信息</p>
      </div>

      <div className="space-y-6 max-w-2xl">
        <ProfileSection profile={profile} loading={loading} onSaved={loadProfile} />
        <PasswordSection />
        <AboutSection />
      </div>
    </div>
  );
}
