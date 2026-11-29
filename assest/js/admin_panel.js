
(function adminModuleFinal(){
  const firebaseConfig = {
    apiKey: "AIzaSyCPs_NSfQvk7AkHXBqHlHxLN2L8tMQCmnM",
    authDomain: "onroadassest.firebaseapp.com",
    databaseURL: "https://onroadassest-default-rtdb.firebaseio.com",
    projectId: "onroadassest",
    storageBucket: "onroadassest.appspot.com",
    messagingSenderId: "894270726321",
    appId: "1:894270726321:web:39ed2c38dd69449f6d0290"
  };
  // intialize firebase

  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const db = firebase.database();

  let currentAdminUid = null;
  let currentAdmin = null;

  // DOM refs (IDs from your HTML)
  const adminNameEl = document.getElementById("adminName");
  const adminAvatarEl = document.getElementById("adminAvatar");
  const recentRequestsContainer = document.getElementById("recentRequests");
  const pendingRequestsEl = document.getElementById("pendingRequests");
  const activeJobsEl = document.getElementById("activeJobs");
  const connectedMechanicListEl = document.getElementById("mechanics") || document.getElementById("connectedMechanicList");
  const mechanicRequestTable = document.getElementById("mechanicRequestTable");

  // Shop form fields 
  const shopForm = document.getElementById("shopForm");
  const shopNameInput = document.getElementById("shopName");
  const ownerNameInput = document.getElementById("ownerName");
  const shopPhoneInput = document.getElementById("shopPhone");
  const shopEmailInput = document.getElementById("shopEmail");
  const shopDescriptionInput = document.getElementById("shopDescription");
  const shopServicesSelect = document.getElementById("shopServices");
  const operatingHoursInput = document.getElementById("operatingHours");
  const serviceRadiusInput = document.getElementById("serviceRadius");
  const shopAddressInput = document.getElementById("shopAddress");
  const latitudeInput = document.getElementById("latitude");
  const longitudeInput = document.getElementById("longitude");
  const fileInput = document.getElementById("fileInput");
  const imagePreview = document.getElementById("imagePreview");
  const isActiveCheckbox = document.getElementById("isActive");

  // other UI
  const recentJobsContainer = document.getElementById("recentRequests"); // reuse
  const activeJobsList = document.getElementById("activeJobsList");

  // AUTH
  auth.onAuthStateChanged(user => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }
    currentAdminUid = user.uid;
    console.log("Admin logged in:", currentAdminUid);
    // Save admin email for mechanic lookup (admin_emails node)
    if (user.email) {
      db.ref("admin_emails/" + currentAdminUid).set(user.email).catch(e => console.warn("admin_emails write failed", e));
    }
    loadAdminProfile(currentAdminUid);
    loadShopDetails(currentAdminUid);
    listenMechanicRequestsForAdmin(currentAdminUid);
    loadConnectedMechanics(currentAdminUid);
    listenActiveJobsCount();
    loadDashboardCounters(currentAdminUid);
  });

  // Load admin profile from users/{uid} from db
  function loadAdminProfile(uid) {
    db.ref("users/" + uid).once("value").then(snap => {
      if (!snap.exists()) return;
      currentAdmin = snap.val();
      adminNameEl && (adminNameEl.textContent = currentAdmin.name || "Admin");
      adminAvatarEl && (adminAvatarEl.textContent = (currentAdmin.name || "A").charAt(0).toUpperCase());
    }).catch(err => console.error("loadAdminProfile err", err));
  }

  /* ------------
     SHOP DETAILS LOAD & SAVE
     shop_details/{adminUid}
  */
  function loadShopDetails(uid) {
    db.ref("shop_details/" + uid).on("value", snap => {
      const data = snap.val();
      if (!data) {
        // show setup modal (if needed)
        return;
      }
      // populate fields
      if (shopNameInput) shopNameInput.value = data.shopName || "";
      if (ownerNameInput) ownerNameInput.value = data.ownerName || "";
      if (shopPhoneInput) shopPhoneInput.value = data.shopPhone || "";
      if (shopEmailInput) shopEmailInput.value = data.shopEmail || "";
      if (shopDescriptionInput) shopDescriptionInput.value = data.shopDescription || "";
      if (operatingHoursInput) operatingHoursInput.value = data.operatingHours || "";
      if (serviceRadiusInput) serviceRadiusInput.value = data.serviceRadius || "";
      if (shopAddressInput) shopAddressInput.value = data.shopAddress || "";
      if (latitudeInput) latitudeInput.value = data.latitude || "";
      if (longitudeInput) longitudeInput.value = data.longitude || "";
      if (isActiveCheckbox) isActiveCheckbox.checked = !!data.isActive;

      // populate services selected
      if (shopServicesSelect && Array.isArray(data.shopServices)) {
        for (let opt of shopServicesSelect.options) {
          opt.selected = data.shopServices.includes(opt.value);
        }
      }

      // show images (if stored as array)
      if (imagePreview) {
        imagePreview.innerHTML = "";
        if (Array.isArray(data.images)) {
          data.images.forEach(url => {
            const div = document.createElement("div");
            div.className = "image-preview";
            div.innerHTML = `<img src="${url}" alt="shop image">`;
            imagePreview.appendChild(div);
          });
        }
      }
    });
  }

  // Save shop details on form submit (shopForm exists and has onsubmit hooked in HTML already)
  function saveShopDetails() {
    if (!currentAdminUid) return alert("Admin not loaded");
    const payload = {
      shopName: shopNameInput?.value || "",
      ownerName: ownerNameInput?.value || "",
      shopPhone: shopPhoneInput?.value || "",
      shopEmail: shopEmailInput?.value || "",
      shopDescription: shopDescriptionInput?.value || "",
      shopServices: Array.from((shopServicesSelect?.selectedOptions || [])).map(o=>o.value),
      operatingHours: operatingHoursInput?.value || "",
      serviceRadius: serviceRadiusInput?.value || "",
      shopAddress: shopAddressInput?.value || "",
      latitude: latitudeInput?.value || "",
      longitude: longitudeInput?.value || "",
      isActive: !!isActiveCheckbox?.checked,
      updatedAt: Date.now()
    };

    // If file input images are present, we upload them to storage and put URLs here.
    // For now we only save metadata (unless you implement storage).
    db.ref("shop_details/" + currentAdminUid).update(payload)
      .then(()=> {
        alert("Shop details saved.");
      })
      .catch(err => {
        console.error("saveShopDetails err", err);
        alert("Failed to save shop details: " + err.message);
      });
  }
  // Expose saveShopDetails to HTML (shopForm onsubmit calls saveShopDetails())
  window.saveShopDetails = saveShopDetails;

  /* -----------------------
     MECHANIC REQUESTS
     mechanic_requests/{adminUid}/{reqId}
  ------------------------*/
  function listenMechanicRequestsForAdmin(adminUid) {
    const reqRef = db.ref("mechanic_requests/" + adminUid);
    reqRef.on("value", snap => {
      const val = snap.val() || {};
      // update pending count
      let count = 0;
      Object.values(val).forEach(r => { if (r && r.status === "pending") count++; });
      pendingRequestsEl && (pendingRequestsEl.textContent = count);

      // render recentRequests
      if (recentRequestsContainer) {
        recentRequestsContainer.innerHTML = "";
        const entries = Object.entries(val);
        entries.sort((a,b)=> (b[1].timestamp||0) - (a[1].timestamp||0));
        entries.forEach(([reqId, req]) => {
          if (!req) return;
          const card = document.createElement("div");
          card.className = "request-card";
          card.innerHTML = `
            <div class="request-header">
              <div><strong>${escapeHtml(req.mechanicName||"Mechanic")}</strong></div>
              <div style="font-size:.85rem;color:#666">${new Date(req.timestamp||Date.now()).toLocaleString()}</div>
            </div>
            <div style="margin-top:.6rem">${escapeHtml(req.phone||"")} • ${escapeHtml(req.email||"")}</div>
            <div class="action-buttons" style="margin-top:.8rem">
              <button class="btn btn-accept" onclick="approveMechanic('${reqId}','${req.mechanicUid || req.mechanicId || ""}')">Accept</button>
              <button class="btn btn-reject" onclick="rejectMechanic('${reqId}')">Reject</button>
            </div>
          `;
          recentRequestsContainer.appendChild(card);
        });
      }

      // render table if exists
      if (mechanicRequestTable) {
        mechanicRequestTable.innerHTML = "";
        Object.entries(val).forEach(([reqId, req]) => {
          if (!req) return;
          const tr = document.createElement("tr");
          tr.innerHTML = `
            <td>${reqId}</td>
            <td>${escapeHtml(req.mechanicUid || req.mechanicId || "")}</td>
            <td>${escapeHtml(req.mechanicName || "")}</td>
            <td>${escapeHtml(req.phone || "")}</td>
            <td>${escapeHtml(req.status || "")}</td>
            <td>
              <button class="btn btn-accept" onclick="approveMechanic('${reqId}','${req.mechanicUid || req.mechanicId || ""}')">Approve</button>
              <button class="btn btn-reject" onclick="rejectMechanic('${reqId}')">Reject</button>
            </td>
          `;
          mechanicRequestTable.appendChild(tr);
        });
      }
    });
  }

  // Approve mechanic: update mechanics/{mechUid}.adminId, mechanics/{mechUid}.shopRef, update request status,
  // AND add shop_details/{adminUid}/staff/{mechUid} for admin's staff list.
 window.approveMechanic = function(reqId, mechUid) {
    if (!currentAdminUid) return alert("Admin not loaded");

    const updates = {};
    updates[`mechanics/${mechUid}/adminId`] = currentAdminUid;
    updates[`mechanics/${mechUid}/shopRef`] = currentAdminUid;

    updates[`mechanic_requests/${currentAdminUid}/${reqId}/status`] = "accepted";
    updates[`mechanic_requests/${currentAdminUid}/${reqId}/approvedAt`] = Date.now();

    db.ref().update(updates)
      .then(() => {
        db.ref("notifications/" + mechUid).push().set({
          title: "Connected Successfully",
          body: "Admin approved your request.",
          time: Date.now(),
          read: false
        });
        alert("Mechanic approved!");
      })
      .catch(err => {
        console.error(err);
        alert("FAILED: " + err.message);
      });
};

  window.rejectMechanic = function(reqId) {
    if (!currentAdminUid) return alert("Admin not loaded");
    db.ref(`mechanic_requests/${currentAdminUid}/${reqId}/status`).set("rejected")
      .then(() => alert("Request rejected"))
      .catch(err => { console.error(err); alert("Failed to reject: " + err.message); });
  };

  // Load connected mechanics (from shop_details.staff) for admin's "Mechanics / Staff" section
  function loadConnectedMechanics(adminUid) {
    db.ref("shop_details/" + adminUid + "/staff").on("value", snap => {
      const staff = snap.val() || {};
      if (!connectedMechanicListEl) return;
      connectedMechanicListEl.innerHTML = "";
      Object.entries(staff).forEach(([mid, s]) => {
        const div = document.createElement("div");
        div.className = "request-card";
        div.innerHTML = `
          <div class="request-header">
            <span class="request-id">${escapeHtml(s.name || s.mechanicId || mid)}</span>
            <span class="status-badge active">Connected</span>
          </div>
          <div class="request-details">
            <div class="detail-item"><strong>Phone:</strong> ${escapeHtml(s.phone || "-")}</div>
            <div class="detail-item"><strong>Added:</strong> ${new Date(s.addedAt || Date.now()).toLocaleDateString()}</div>
          </div>
          <div class="action-buttons">
            <button class="btn btn-assign" onclick="assignJob('${mid}')">Assign Job</button>
            <button class="btn btn-reject" onclick="removeStaff('${mid}')">Remove</button>
          </div>
        `;
        connectedMechanicListEl.appendChild(div);
      });
    });
  }

  // Remove staff (unassign mechanic from this shop)
  window.removeStaff = function(mechUid) {
    if (!currentAdminUid) return alert("Admin not loaded");
    const updates = {};
    updates[`shop_details/${currentAdminUid}/staff/${mechUid}`] = null; // remove from staff
    updates[`mechanics/${mechUid}/adminId`] = null;
    updates[`mechanics/${mechUid}/shopRef`] = null;
    db.ref().update(updates).then(()=> alert("Mechanic removed from staff"))
      .catch(err => { console.error(err); alert("Failed: " + err.message); });
  };

  // assign job to mechanic
  window.assignJob = function(mechanicUid) {
    if (!mechanicUid) return alert("Select mechanic");
    const jobDesc = prompt("Enter job description (short):");
    if (!jobDesc) return;
    const jobId = db.ref().push().key;
    const jobObj = {
      id: jobId,
      description: jobDesc,
      assignedBy: currentAdminUid,
      timestamp: Date.now(),
      status: "assigned"
    };
    db.ref(`active_jobs/${mechanicUid}/${jobId}`).set(jobObj).then(()=> {
      db.ref("notifications/" + mechanicUid).push().set({
        title: "New Job Assigned",
        body: jobDesc,
        type: "job_assigned",
        jobId,
        time: Date.now(),
        read: false
      });
      alert("Job assigned");
    }).catch(err => { console.error(err); alert("Assign failed: " + err.message); });
  };

  // count active jobs assigned by this admin
  function listenActiveJobsCount() {
    db.ref("active_jobs").on("value", snap => {
      let count = 0;
      snap.forEach(mechSnap => mechSnap.forEach(jobSnap =>{
        const job = jobSnap.val();
        if (job && job.assignedBy === currentAdminUid && job.status && job.status !== "completed" && job.status !== "rejected") count++;
      }));
      activeJobsEl && (activeJobsEl.textContent = count);
    });
  }

  // dashboard counters (earnings & ratings)
  function loadDashboardCounters(uid) {
    const todayEarnings = document.getElementById("todayEarnings");
    const avgRating = document.getElementById("avgRating");

    db.ref("earnings/" + uid).on("value", snap => {
      let totalToday = 0;
      const today = new Date().toISOString().split("T")[0];
      const val = snap.val() || {};
      Object.values(val).forEach(e => { if ((e.date||"") === today) totalToday += Number(e.amount||0); });
      todayEarnings && (todayEarnings.textContent = "₹" + totalToday);
    });

    db.ref("reviews/" + uid).on("value", snap => {
      const obj = snap.val() || {};
      const arr = Object.values(obj);
      const avg = arr.length ? (arr.reduce((s,r)=> s + Number(r.rating||0),0)/arr.length).toFixed(1) : "0.0";
      avgRating && (avgRating.textContent = avg);
    });
  }

  // helper
  function escapeHtml(s) {
    if (!s) return "";
    return String(s).replace(/[&<>"'`=\/]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;','`':'&#x60;','=':'&#x3D;'}[c]));
  }

  // logout
  window.logout = () => auth.signOut().then(()=> window.location.href = "index.html");

  // navigation (works without element param)
  window.showSection = function(sectionId, element) {
    document.querySelectorAll(".content-section").forEach(sec => sec.classList.remove("active"));
    const target = document.getElementById(sectionId);
    if (target) target.classList.add("active");
    document.querySelectorAll(".sidebar-menu a").forEach(a => a.classList.remove("active"));
    document.querySelectorAll(".sidebar-menu a").forEach(a => {
      const attr = a.getAttribute("onclick") || "";
      if (attr.includes("'" + sectionId + "'") || attr.includes('"' + sectionId + '"')) a.classList.add("active");
    });
    // close mobile sidebar
    const sb = document.getElementById("sidebar"), burger = document.querySelector(".hamburger");
    if (sb && sb.classList.contains("active")) { sb.classList.remove("active"); burger && burger.classList.remove("active"); }
  };

  window.toggleSidebar = function() {
    const sidebar = document.getElementById("sidebar"), burger = document.querySelector(".hamburger");
    sidebar && sidebar.classList.toggle("active"); burger && burger.classList.toggle("active");
  };

  // expose saveShopDetails already via window.saveShopDetails earlier
})();