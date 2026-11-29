


(function mechanicModuleFinal(){
  // Load firebase v8 if missing, then start
  function ensureFirebase(cb) {
    if (window.firebase && firebase.initializeApp) return cb();
    const s1 = document.createElement("script");
    s1.src = "https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js";
    s1.onload = () => {
      const s2 = document.createElement("script"); s2.src = "https://www.gstatic.com/firebasejs/8.10.1/firebase-auth.js"; document.head.appendChild(s2);
      const s3 = document.createElement("script"); s3.src = "https://www.gstatic.com/firebasejs/8.10.1/firebase-database.js"; document.head.appendChild(s3);
      setTimeout(()=> cb(), 250);
    };
    document.head.appendChild(s1);
  }

  ensureFirebase(start);

  function start() {
    const firebaseConfig = {
        apiKey: "AIzaSyCPs_NSfQvk7AkHXBqHlHxLN2L8tMQCmnM",
        authDomain: "onroadassest.firebaseapp.com",
        databaseURL: "https://onroadassest-default-rtdb.firebaseio.com",
        projectId: "onroadassest",
        storageBucket: "onroadassest.firebasestorage.app",
        messagingSenderId: "894270726321",
        appId: "1:894270726321:web:39ed2c38dd69449f6d0290",
        measurementId: "G-GV418TMBC0"
    };
    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const db = firebase.database();

    let mechanicUid = null;
    let mechanicData = null;

    // DOM refs (your HTML IDs)
    const mechanicNameEl = document.querySelector(".mechanic-name");
    const mechanicAvatarEl = document.querySelector(".mechanic-avatar");
    const availabilityToggle = document.getElementById("availabilityToggle");
    const connectedAdminLabel = document.getElementById("connectedAdminLabel");
    const profileFullName = document.getElementById("profileFullName");
    const profilePhone = document.getElementById("profilePhone");
    const profileEmail = document.getElementById("profileEmail");
    const profileExperience = document.getElementById("profileExperience");
    const profileSpec = document.getElementById("profileSpec");
    const profileVehicleType = document.getElementById("profileVehicleType");
    const profileVehicleNumber = document.getElementById("profileVehicleNumber");
    const saveProfileBtn = document.getElementById("saveProfileBtn");
    const connectAdminBtn = document.getElementById("connectAdminBtn");

    const assignedJobsList = document.getElementById("assignedJobsList");
    const assignedJobsFullList = document.getElementById("assignedJobsFullList");
    const activeJobsList = document.getElementById("activeJobsList");

    const kpiActiveJobs = document.getElementById("kpi-activeJobs");
    const kpiAssignedJobs = document.getElementById("kpi-assignedJobs");
    const kpiTodayEarnings = document.getElementById("kpi-todayEarnings");
    const kpiRating = document.getElementById("kpi-rating");

    const jobHistoryBody = document.getElementById("jobHistoryBody");
    const earningsBody = document.getElementById("earningsBody");
    const totalEarningsEl = document.getElementById("totalEarnings");
    const pendingPayoutEl = document.getElementById("pendingPayout");
    const receivedEarningsEl = document.getElementById("receivedEarnings");

    const reviewsAvg = document.getElementById("reviewsAvg");
    const reviewsTotal = document.getElementById("reviewsTotal");

    const rejectionModal = document.getElementById("rejectionModal");
    const rejectionReason = document.getElementById("rejectionReason");
    const rejectJobIdEl = document.getElementById("rejectJobId");
    let rejectJobId = null;

    auth.onAuthStateChanged(user => {
      if (!user) { window.location.href = "login.html"; return; }
      mechanicUid = user.uid;
      console.log("Mechanic logged in:", mechanicUid);
      bindUI();
      loadMechanicProfile();
      listenMechanicAdminChanges(); // watch for admin connection
      listenNotifications();
      loadJobsRealtime();
      loadJobHistory();
      loadEarnings();
      loadReviews();
    });

    function bindUI() {
      if (saveProfileBtn) saveProfileBtn.onclick = saveProfile;
      if (connectAdminBtn) connectAdminBtn.onclick = connectAdminByEmail;
      if (rejectionModal) {
        document.getElementById("cancelRejectionBtn").onclick = () => rejectionModal.classList.remove("active");
        document.getElementById("submitRejectionBtn").onclick = () => {
          const reason = rejectionReason.value.trim();
          if (!reason) return alert("Enter reason");
          updateJobStatus(rejectJobId, "rejected", { rejectionReason: reason });
          rejectionModal.classList.remove("active");
          rejectionReason.value = "";
        };
      }
      if (availabilityToggle) availabilityToggle.onclick = () => {
        const newState = !availabilityToggle.classList.contains("active");
        availabilityToggle.classList.toggle("active", newState);
        if (mechanicUid) db.ref("mechanics/" + mechanicUid + "/availability").set(newState);
      };

      window.toggleSidebar = () => {
        document.getElementById("sidebar").classList.toggle("active");
        document.querySelector(".hamburger").classList.toggle("active");
      };

      window.showSection = (sectionId) => {
        document.querySelectorAll(".content-section").forEach(s => s.classList.remove("active"));
        const target = document.getElementById(sectionId);
        if (target) target.classList.add("active");
        document.querySelectorAll(".sidebar-menu a").forEach(a => a.classList.remove("active"));
        document.querySelectorAll(".sidebar-menu a").forEach(a => {
          const attr = a.getAttribute("onclick") || "";
          if (attr.includes("'" + sectionId + "'") || attr.includes('"' + sectionId + '"')) a.classList.add("active");
        });
      };
    }

    function loadMechanicProfile() {
      if (!mechanicUid) return;
      db.ref("mechanics/" + mechanicUid).on("value", snap => {
        if (!snap.exists()) createDefaultProfile();
        mechanicData = snap.val() || {};
        updateProfileUI();
      });
    }

    function createDefaultProfile() {
      if (!mechanicUid) return;
      db.ref("mechanics/" + mechanicUid).set({
        name: "",
        email: auth.currentUser?.email || "",
        phone: "",
        experience: "",
        specializations: [],
        vehicleType: "",
        vehicleNumber: "",
        adminId: null,
        shopRef: null,
        availability: true,
        updatedAt: Date.now()
      });
    }

    function updateProfileUI() {
      if (!mechanicData) return;
      mechanicNameEl && (mechanicNameEl.textContent = mechanicData.name || "Mechanic");
      mechanicAvatarEl && (mechanicAvatarEl.textContent = (mechanicData.name||"M").charAt(0).toUpperCase());
      profileFullName && (profileFullName.value = mechanicData.name || "");
      profilePhone && (profilePhone.value = mechanicData.phone || "");
      profileEmail && (profileEmail.value = mechanicData.email || "");
      profileExperience && (profileExperience.value = mechanicData.experience || "");
      profileVehicleType && (profileVehicleType.value = mechanicData.vehicleType || "");
      profileVehicleNumber && (profileVehicleNumber.value = mechanicData.vehicleNumber || "");
      if (profileSpec) for (let opt of profileSpec.options) opt.selected = (mechanicData.specializations||[]).includes(opt.value);
      availabilityToggle && availabilityToggle.classList.toggle("active", !!mechanicData.availability);

      // show connected admin/shop if present
      if (!mechanicData.adminId && !mechanicData.shopRef) {
        connectedAdminLabel && (connectedAdminLabel.textContent = "Not connected");
      } else {
        const adminId = mechanicData.adminId || mechanicData.shopRef;
        if (!adminId) { connectedAdminLabel && (connectedAdminLabel.textContent = "Not connected"); return; }
        // load shop details
        db.ref("shop_details/" + adminId).once("value").then(snap => {
          const shop = snap.val();
          if (shop) {
            connectedAdminLabel && (connectedAdminLabel.textContent = `${shop.shopName || "Shop"} (${shop.shopPhone || ""})`);
          } else {
            // fallback to users/{adminId} name
            db.ref("users/" + adminId).once("value").then(usnap => {
              const u = usnap.val();
              connectedAdminLabel && (connectedAdminLabel.textContent = u ? `${u.name || u.email}` : adminId);
            });
          }
        }).catch(err => console.warn("load shop details for mechanic failed", err));
      }
    }

    function saveProfile() {
      if (!mechanicUid) return alert("Not loaded");
      const updated = {
        name: profileFullName?.value || "",
        phone: profilePhone?.value || "",
        email: profileEmail?.value || "",
        experience: profileExperience?.value || "",
        vehicleType: profileVehicleType?.value || "",
        vehicleNumber: profileVehicleNumber?.value || "",
        specializations: [...(profileSpec?.selectedOptions || [])].map(o=>o.value),
        availability: availabilityToggle?.classList.contains("active"),
        updatedAt: Date.now()
      };
      db.ref("mechanics/" + mechanicUid).update(updated).then(()=> alert("Profile updated")).catch(err=>{ console.error(err); alert("Failed: "+err.message) });
    }

    // Connect to admin by email (search admin_emails node)
    async function connectAdminByEmail() {
      const email = prompt("Enter admin email:");
      if (!email) return;
      try {
        const snap = await db.ref("admin_emails").orderByValue().equalTo(email.trim()).once("value");
        if (!snap.exists()) return alert("Admin not found. Ask the shop owner to share their registered email.");
        const adminUid = Object.keys(snap.val())[0];

        const reqRef = db.ref("mechanic_requests/" + adminUid).push();
        await reqRef.set({
          mechanicUid,
          mechanicName: mechanicData?.name || "",
          phone: mechanicData?.phone || "",
          email: mechanicData?.email || auth.currentUser?.email || "",
          timestamp: Date.now(),
          status: "pending"
        });
        alert("Request sent to admin");
      } catch (err) {
        console.error("connectAdminByEmail err", err);
        alert("Failed to send request: " + err.message);
      }
    }
    window.connectAdminByEmail = connectAdminByEmail;

    // Listen for adminId/shopRef change on mechanic node so UI updates when admin accepts
    function listenMechanicAdminChanges() {
      if (!mechanicUid) return;
      db.ref("mechanics/" + mechanicUid + "/adminId").on("value", snap => {
        const a = snap.val();
        if (a) {
          // load shop details when admin id set
          db.ref("shop_details/" + a).once("value").then(snap2 => {
            const shop = snap2.val();
            if (shop) {
              connectedAdminLabel && (connectedAdminLabel.textContent = `${shop.shopName || "Shop"} (${shop.shopPhone||""})`);
            } else {
              db.ref("users/" + a).once("value").then(snapu => {
                const u = snapu.val();
                connectedAdminLabel && (connectedAdminLabel.textContent = u ? `${u.name}` : a);
              });
            }
          }).catch(err => console.warn("shop load err", err));
        }
      });

      // also listen to shopRef in case admin wrote shopRef instead
      db.ref("mechanics/" + mechanicUid + "/shopRef").on("value", snap => {
        const s = snap.val();
        if (s) {
          db.ref("shop_details/" + s).once("value").then(snap2 => {
            const shop = snap2.val();
            if (shop) connectedAdminLabel && (connectedAdminLabel.textContent = `${shop.shopName || "Shop"} (${shop.shopPhone||""})`);
          }).catch(e => console.warn(e));
        }
      });
    }

    // notifications listener
    function listenNotifications() {
      if (!mechanicUid) return;
      db.ref("notifications/" + mechanicUid).on("child_added", snap => {
        const n = snap.val();
        if (!n) return;
        showToast(n.title || "Notification", n.body || "");
      });
    }
    function showToast(title, body) {
      const t = document.createElement("div");
      t.style = "position:fixed;right:20px;bottom:20px;background:#fff;padding:12px;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.12);z-index:9999;";
      t.innerHTML = `<strong>${escapeHtml(title)}</strong><div style="font-size:.9rem;color:#333">${escapeHtml(body)}</div>`;
      document.body.appendChild(t);
      setTimeout(()=> t.remove(), 6000);
    }

    // Real-time jobs
    function loadJobsRealtime() {
      if (!mechanicUid) return;
      db.ref("active_jobs/" + mechanicUid).on("value", snap => {
        const jobs = snap.val() || {};
        renderJobs(jobs);
        updateKPIs(jobs);
      });
    }
    function updateKPIs(jobs) {
      let assigned = 0, active = 0;
      Object.values(jobs||{}).forEach(j=> {
        if (!j.status || j.status === "pending" || j.status === "assigned") assigned++;
        else active++;
      });
      kpiAssignedJobs && (kpiAssignedJobs.textContent = assigned);
      kpiActiveJobs && (kpiActiveJobs.textContent = active);
    }
    function renderJobs(jobs) {
      assignedJobsList && (assignedJobsList.innerHTML = "");
      assignedJobsFullList && (assignedJobsFullList.innerHTML = "");
      activeJobsList && (activeJobsList.innerHTML = "");
      const arr = Object.keys(jobs||{}).map(id => ({ id, ...(jobs[id]||{}) }));
      arr.sort((a,b)=> (b.timestamp||b.assignedAt||0) - (a.timestamp||a.assignedAt||0));
      arr.forEach(job => {
        const card = createJobCard(job);
        if (!job.status || job.status === "pending" || job.status === "assigned") {
          assignedJobsList && assignedJobsList.appendChild(card.cloneNode(true));
          assignedJobsFullList && assignedJobsFullList.appendChild(card);
        } else {
          activeJobsList && activeJobsList.appendChild(card);
        }
      });
    }
    function createJobCard(job) {
      const card = document.createElement("div"); card.className = "job-card";
      const statusClass = (job.status||"pending").replace("_","-");
      const statusText = (job.status||"pending").replace("_"," ").toUpperCase();
      card.innerHTML = `
        <div class="job-header">
          <div>
            <div class="job-id">${escapeHtml(job.id||job.jobId||"")}</div>
            <div style="font-size:.95rem">${escapeHtml(job.serviceType||job.description||"-")} • ₹${escapeHtml(job.amount||job.price||0)}</div>
            <div style="font-size:.85rem;color:#666">${escapeHtml(job.customerName||"Customer")} • ${escapeHtml(job.customerPhone||"-")}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:.5rem;align-items:flex-end">
            <span class="status-badge ${statusClass}">${statusText}</span>
            <div style="font-size:.8rem;color:#666">${new Date(job.timestamp||job.assignedAt||Date.now()).toLocaleString()}</div>
          </div>
        </div>
        <div class="job-details"><div class="detail-item"><strong>Location:</strong> ${escapeHtml(job.location||job.address||"-")}</div></div>
        <div class="map-container">🗺 Map preview</div>
        <div class="action-buttons"></div>
      `;
      const actions = card.querySelector(".action-buttons");
      if (!job.status || job.status === "pending" || job.status === "assigned") {
        addBtn(actions, "✓ Accept", "btn-accept", ()=> updateJobStatus(job.id, "on_the_way"));
        addBtn(actions, "✗ Reject", "btn-reject", ()=> openRejectionModal(job.id));
      } else if (job.status === "on_the_way" || job.status === "accepted") {
        addBtn(actions, "🗺 Navigate", "btn-navigate", ()=> openNavigation(job));
        addBtn(actions, "🚗 Arrived", "btn-start", ()=> updateJobStatus(job.id, "arrived"));
      } else if (job.status === "arrived") {
        addBtn(actions, "✓ Complete", "btn-complete", ()=> updateJobStatus(job.id, "completed"));
      }
      return card;
    }
    function addBtn(parent, label, cls, cb) { const b = document.createElement("button"); b.className = "btn " + cls; b.textContent = label; b.onclick = cb; parent.appendChild(b); }

    function updateJobStatus(jobId, status, extra={}) {
      if (!mechanicUid) return;
      const ref = db.ref(`active_jobs/${mechanicUid}/${jobId}`);
      ref.update({ status, updatedAt: Date.now(), ...extra }).then(()=> {
        if (status === "completed" || status === "rejected") {
          ref.once("value").then(snap=> {
            if (!snap.exists()) return;
            const job = snap.val();
            db.ref(`job_history/${mechanicUid}/${jobId}`).set({ ...job, finalStatus: status, finishedAt: Date.now() }).then(()=> ref.remove());
            if (status === "completed") {
              const amt = Number(job.amount || job.price || 0);
              db.ref(`earnings/${mechanicUid}`).push().set({
                jobId,
                amount: amt,
                service: job.serviceType || job.description || "",
                date: new Date().toISOString().split("T")[0],
                status: "available",
                createdAt: Date.now()
              });
            }
          });
        }
      }).catch(err => { console.error(err); alert("Update failed: "+err.message); });
    }

    window.openRejectionModal = (id) => { rejectJobId = id; rejectJobIdEl && (rejectJobIdEl.textContent = "#" + id); rejectionModal && rejectionModal.classList.add("active"); };
    function openNavigation(job) { if (!job.latitude || !job.longitude) return alert("No coordinates"); window.open(`https://www.google.com/maps/dir/?api=1&destination=${job.latitude},${job.longitude}`); }
    window.openNavigation = openNavigation;

    function loadJobHistory() {
      if (!mechanicUid) return;
      db.ref("job_history/" + mechanicUid).on("value", snap => { const hist = snap.val() || {}; renderHistory(hist); });
    }
    function renderHistory(hist) {
      jobHistoryBody && (jobHistoryBody.innerHTML = "");
      const arr = Object.keys(hist||{}).map(id => ({ id, ...(hist[id]||{}) })).sort((a,b)=> (b.finishedAt||0)-(a.finishedAt||0));
      if (!arr.length) { jobHistoryBody && (jobHistoryBody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No jobs yet</td></tr>`); return; }
      arr.forEach(j => { const tr = document.createElement("tr"); tr.innerHTML = `<td>${j.id}</td><td>${new Date(j.finishedAt||Date.now()).toLocaleDateString()}</td><td>${escapeHtml(j.serviceType||j.description||"-")}</td><td>${escapeHtml(j.customerName||"-")}</td><td>₹${escapeHtml(j.amount||j.price||0)}</td><td>${j.rating ? "⭐"+j.rating : "-"}</td><td><span class="status-badge completed">DONE</span></td>`; jobHistoryBody.appendChild(tr); });
    }

    function loadEarnings() { if (!mechanicUid) return; db.ref("earnings/" + mechanicUid).on("value", snap => { const data = snap.val() || {}; renderEarnings(data); }); }
    function renderEarnings(data) {
      earningsBody && (earningsBody.innerHTML = "");
      let total=0,pending=0,received=0,today=0; const todayDate = new Date().toISOString().split("T")[0];
      Object.values(data||{}).forEach(e => { const amt=Number(e.amount||0); total+=amt; if(e.status==="pending") pending+=amt; else received+=amt; if(e.date===todayDate) today+=amt; const tr=document.createElement("tr"); tr.innerHTML=`<td>${e.date}</td><td>${e.jobId}</td><td>${escapeHtml(e.service||"")}</td><td>₹${amt}</td><td>${escapeHtml(e.status||"")}</td>`; earningsBody.appendChild(tr); });
      totalEarningsEl && (totalEarningsEl.textContent = "₹"+total); pendingPayoutEl && (pendingPayoutEl.textContent="₹"+pending); receivedEarningsEl && (receivedEarningsEl.textContent="₹"+received); kpiTodayEarnings && (kpiTodayEarnings.textContent="₹"+today);
    }

    function loadReviews() { if (!mechanicUid) return; db.ref("reviews/" + mechanicUid).on("value", snap => { const obj=snap.val()||{}; const arr=Object.values(obj||[]); const avg=arr.length ? (arr.reduce((s,r)=>s+Number(r.rating||0),0)/arr.length).toFixed(1) : "0.0"; reviewsAvg && (reviewsAvg.textContent=avg); reviewsTotal && (reviewsTotal.textContent=arr.length); kpiRating && (kpiRating.textContent=avg); }); }

    // Listen for admin/shop assign changes for this mechanic
    function listenMechanicAdminChanges() {
      if (!mechanicUid) return;
      db.ref("mechanics/" + mechanicUid + "/adminId").on("value", snap => {
        const adminId = snap.val();
        if (!adminId) return;
        db.ref("shop_details/" + adminId).once("value").then(snap2 => {
          const shop = snap2.val();
          if (shop) connectedAdminLabel && (connectedAdminLabel.textContent = `${shop.shopName || "Shop"} (${shop.shopPhone || ""})`);
          else db.ref("users/" + adminId).once("value").then(su => { const u=su.val(); connectedAdminLabel && (connectedAdminLabel.textContent = u ? `${u.name || u.email}` : adminId); });
        }).catch(e=>console.warn(e));
      });
      db.ref("mechanics/" + mechanicUid + "/shopRef").on("value", snap => {
        const shopRef = snap.val();
        if (!shopRef) return;
        db.ref("shop_details/" + shopRef).once("value").then(snap2 => {
          const shop = snap2.val();
          if (shop) connectedAdminLabel && (connectedAdminLabel.textContent = `${shop.shopName || "Shop"} (${shop.shopPhone || ""})`);
        }).catch(e=>console.warn(e));
      });
    }

    // util
    function escapeHtml(s){ if(!s) return ""; return String(s).replace(/[&<>"'`=\/]/g, c=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;','`':'&#x60;','=':'&#x3D;'}[c])); }
  } // end start
})();

