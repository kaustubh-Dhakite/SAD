import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useNotifications } from "../context/NotificationContext";
import { Bell, CheckCheck, Clock, ArrowRight, CheckCircle2 } from "lucide-react";

const NotificationsPage = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [filterUnread, setFilterUnread] = useState(false);

  const displayed = filterUnread ? notifications.filter((n) => !n.is_read) : notifications;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
            In-App Alerts
          </span>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Notifications Center
          </h1>
          <p className="text-xs text-slate-500">
            Real-time notifications regarding your reported issues, verification progress, and municipal resolutions.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-bold transition"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All as Read</span>
            </button>
          )}

          <button
            onClick={() => setFilterUnread(!filterUnread)}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
              filterUnread
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {filterUnread ? "Show All" : `Unread Only (${unreadCount})`}
          </button>
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden divide-y divide-slate-100">
        {displayed.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Bell className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-bold text-sm text-slate-800">No notifications</h3>
            <p className="text-xs text-slate-500">
              {filterUnread ? "You have read all your notifications!" : "You're all caught up."}
            </p>
          </div>
        ) : (
          displayed.map((n) => {
            const notifId = n.id || n._id;
            const dt = n.created_at ? new Date(n.created_at).toLocaleString() : "";

            return (
              <div
                key={notifId}
                className={`p-4 sm:p-5 hover:bg-slate-50/70 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                  !n.is_read ? "bg-blue-50/30" : ""
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.is_read && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0"></span>
                    )}
                    <h4 className="font-bold text-sm text-slate-900">{n.title}</h4>
                    <span className="text-[10px] text-slate-400 font-mono">{dt}</span>
                  </div>
                  <p className="text-xs text-slate-600 max-w-xl">{n.message}</p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  {!n.is_read && (
                    <button
                      onClick={() => markAsRead(notifId)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                    >
                      Mark Read
                    </button>
                  )}

                  {n.issue_id && (
                    <Link
                      to={`/issues/${n.issue_id}`}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition shadow-xs"
                    >
                      <span>View Issue</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
