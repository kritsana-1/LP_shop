const API_URL = "http://localhost/Location_print_shop/LP_shop/config.php";

let shops = [];
let currentEditId = null;
let isAdminLoggedIn = false;

const userModeBtn = document.getElementById("userModeBtn");
const adminModeBtn = document.getElementById("adminModeBtn");
const userMode = document.getElementById("userMode");
const adminMode = document.getElementById("adminMode");
const adminLogin = document.getElementById("adminLogin");
const adminDashboard = document.getElementById("adminDashboard");
const shopDrawer = document.getElementById("shopDrawer");
const shopModal = document.getElementById("shopModal");
const errorModal = document.getElementById("errorModal");
const searchInput = document.getElementById("searchInput");
const addShopBtn = document.getElementById("addShopBtn");

let isDrawerOpening = false;

// โหลดข้อมูลร้าน
document.addEventListener("DOMContentLoaded", () => {
  fetchShops();
  const adminLoginForm = document.getElementById("adminLoginForm");
  const adminPasswordInput = document.getElementById("adminPassword");
  adminLoginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const password = adminPasswordInput.value.trim();
    if (password === "admin123") {
      isAdminLoggedIn = true;
      adminLogin.classList.add("hidden");
      adminDashboard.classList.remove("hidden");
      renderAdminShops();
    } else {
      alert("รหัสผ่านไม่ถูกต้อง");
    }
  });
});

// ฟังก์ชันช่วย format ที่อยู่
const getFullAddress = (addressDetail) => {
  if (
    !addressDetail ||
    (!addressDetail.houseNumber &&
      !addressDetail.subDistrict &&
      !addressDetail.district &&
      !addressDetail.province &&
      !addressDetail.postalCode)
  )
    return "ไม่ระบุที่อยู่";
  const { houseNumber, subDistrict, district, province, postalCode } = addressDetail;
  const parts = [houseNumber, subDistrict, district, province, postalCode].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : "ไม่ระบุที่อยู่";
};

// --- Fetch Shops
async function fetchShops() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    shops = await response.json();
    renderShops();
    if (isAdminLoggedIn) renderAdminShops();
  } catch (error) {
    showErrorModal("ไม่สามารถโหลดข้อมูลร้านค้าได้: " + error.message);
    console.error(error);
  }
}

// --- Search
searchInput.addEventListener("input", (e) => {
  const term = e.target.value.toLowerCase();
  const filtered = shops.filter(
    (shop) =>
      shop.name.toLowerCase().includes(term) ||
      (shop.area && shop.area.toLowerCase().includes(term)) ||
      (shop.openingDays && shop.openingDays.toLowerCase().includes(term)) ||
      (shop.phone && shop.phone.toLowerCase().includes(term)) ||
      (shop.addressDetail &&
        getFullAddress(shop.addressDetail).toLowerCase().includes(term)) ||
      (shop.services &&
        shop.services.some((s) => s.toLowerCase().includes(term))
      )
  );
  renderShops(filtered);
});

function openAdminMode() {
  userMode.classList.add("hidden");
  adminMode.classList.remove("hidden");
}

function openUserMode() {
  adminMode.classList.add("hidden");
  userMode.classList.remove("hidden");
}

async function deleteShop(id) {
  if (!confirm("คุณแน่ใจหรือไม่ว่าต้องการลบร้านนี้?")) return;
  try {
    const res = await fetch(`${API_URL}?id=${id}`, { method: "DELETE" });
    await res.json();
    fetchShops();
  } catch (err) {
    console.error("เกิดข้อผิดพลาดในการลบ:", err);
  }
}

function renderAdminShops() {
  const adminShopList = document.getElementById("adminShopList");
  adminShopList.innerHTML = "";
  shops.forEach((shop) => {
    const card = document.createElement("div");
    card.className = "bg-white rounded-xl shadow-md p-6 flex justify-between mb-3";
    card.innerHTML = `
      <div>
        <h3 class="font-bold">${shop.name}</h3>
        <p>${shop.phone || "-"}</p>
      </div>
      <div class="flex space-x-2">
        <button class="bg-yellow-400 px-3 py-1 rounded editBtn">แก้ไข</button>
        <button class="bg-red-500 px-3 py-1 rounded deleteBtn">ลบ</button>
      </div>
    `;
    card.querySelector(".editBtn").addEventListener("click", () => openEditModal(shop));
    card.querySelector(".deleteBtn").addEventListener("click", () => deleteShop(shop.id));
    adminShopList.appendChild(card);
  });
}

function openEditModal(shop) {
  currentEditId = shop.id;
  document.getElementById("modalTitle").textContent = "แก้ไขร้าน";
  document.getElementById("shopName").value = shop.name || "";
  document.getElementById("shopPhone").value = shop.phone || "";
  document.getElementById("shopOpenTime").value = shop.openTime || "";
  document.getElementById("shopCloseTime").value = shop.closeTime || "";
  document.getElementById("shopArea").value = shop.area || "";
  document.getElementById("shopContactMore").value = shop.contactMore || "";
  document.getElementById("shopServices").value = shop.services?.join(", ") || "";
  const addr = shop.addressDetail || {};
  document.getElementById("shopAddressId").value = addr.addressId || 0;
  document.getElementById("shopAddressHouseNumber").value = addr.houseNumber || "";
  document.getElementById("shopAddressSubDistrict").value = addr.subDistrict || "";
  document.getElementById("shopAddressDistrict").value = addr.district || "";
  document.getElementById("shopAddressProvince").value = addr.province || "";
  document.getElementById("shopAddressPostalCode").value = addr.postalCode || "";
  shopModal.classList.remove("hidden");
}

adminModeBtn.addEventListener("click", openAdminMode);
userModeBtn.addEventListener("click", openUserMode);

addShopBtn.addEventListener("click", () => {
  currentEditId = null;
  document.getElementById("modalTitle").textContent = "เพิ่มร้านใหม่";
  document.getElementById("shopForm").reset();
  shopModal.classList.remove("hidden");
});

document.getElementById("cancelModal").addEventListener("click", () => {
  shopModal.classList.add("hidden");
  fetchShops(); // โหลดข้อมูลใหม่
  if (isAdminLoggedIn) openAdminMode(); // ทำให้ยังอยู่ใน Admin Mode
});

// --- บันทึกข้อมูลร้าน (เพิ่ม/แก้ไข)
document.getElementById("shopForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  console.log(">>> กดบันทึกแล้ว");
  const el = document.getElementById("shopAddressId");
  console.log(">>> el =", el);

  const shopData = {
    id: currentEditId, // store id
    name: document.getElementById("shopName").value,
    phone: document.getElementById("shopPhone").value,
    openTime: document.getElementById("shopOpenTime").value,
    closeTime: document.getElementById("shopCloseTime").value,
    area: document.getElementById("shopArea").value,
    contactMore: document.getElementById("shopContactMore").value,
    services: document
      .getElementById("shopServices")
      .value.split(",")
      .map((s) => s.trim()),
    addressDetail: {
      addressId: parseInt(document.getElementById("shopAddressId")?.value || 0),
      houseNumber: document.getElementById("shopAddressHouseNumber").value,
      subDistrict: document.getElementById("shopAddressSubDistrict").value,
      district: document.getElementById("shopAddressDistrict").value,
      province: document.getElementById("shopAddressProvince").value,
      postalCode: document.getElementById("shopAddressPostalCode").value,
    },
  };

  try {
    let method = currentEditId ? "PUT" : "POST"; // กำหนด method ตามการแก้ไขหรือเพิ่ม
    let url = API_URL + (currentEditId ? `?id=${currentEditId}` : "");

    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(shopData),
    });

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    if (currentEditId) shopData.id = currentEditId;

    shopModal.classList.add("hidden");
    fetchShops(); // โหลดข้อมูลร้านใหม่
  } catch (err) {
    showErrorModal("ไม่สามารถบันทึกข้อมูลได้: " + err.message);
  }
});

// --- Render Shops (User)
function renderShops(shopsToRender = shops) {
  const shopList = document.getElementById("shopList");
  shopList.innerHTML = "";
  if (shopsToRender.length === 0) {
    shopList.innerHTML =
      '<p class="col-span-full text-center text-gray-500 text-lg">ไม่พบร้านค้าที่ตรงกับเงื่อนไข</p>';
    return;
  }
  shopsToRender.forEach((shop) => {
    const address = getFullAddress(shop.addressDetail);
    const card = document.createElement("div");
    card.className =
      "bg-white rounded-xl shadow-md card-hover cursor-pointer fade-in border-t-4 border-blue-400 shop-card";
    card.innerHTML = `
      <div class="p-6">
        <h3 class="text-xl font-bold text-gray-800 mb-2">${shop.name}</h3>
        <p class="text-gray-600 mb-3 line-clamp-2">${address}</p>
        <div class="flex items-center text-sm text-gray-700 mb-2">
          <svg class="w-4 h-4 mr-2 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 2.222a1 1 0 01-.608 1.184l-1.547.773a11.47 11.47 0 005.148 5.148l.773-1.547a1 1 0 011.184-.608l2.222.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z"></path>
          </svg>
          ${shop.phone || "ไม่ระบุ"}
        </div>
        <div class="flex items-center text-sm text-gray-700">
          <svg class="w-4 h-4 mr-2 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l3 3a1 1 0 001.414-1.414L11 9.586V6z" clip-rule="evenodd"></path>
          </svg>
          ${
            shop.openTime && shop.closeTime
              ? `${shop.openTime} - ${shop.closeTime} น.`
              : "ไม่ระบุเวลา"
          }
        </div>
        <div class="mt-4 text-right">
          <span class="text-blue-500 text-sm font-medium hover:text-blue-700 transition-colors">คลิกเพื่อดูรายละเอียด →</span>
        </div>
      </div>
    `;
    card.addEventListener("mousedown", () => {
      isDrawerOpening = true;
    });
    card.addEventListener("click", () => openShopDrawer(shop));
    shopList.appendChild(card);
  });
}

// --- Drawer
function openShopDrawer(shop) {
  document.getElementById("drawerShopName").textContent = shop.name;
  const address = getFullAddress(shop.addressDetail);
  const servicesHtml =
    shop.services
      ?.map(
        (s) =>
          `<span class="bg-blue-100 text-blue-800 text-sm font-medium px-3 py-1 rounded-full">${s.trim()}</span>`
      )
      .join("") || '<span class="text-gray-500">ไม่ระบุบริการ</span>';

  shopDrawer.querySelector("#drawerContent").innerHTML = `
    <div class="space-y-6">
      <!-- ข้อมูลทั่วไป -->
      <div class="bg-blue-50 p-4 rounded-xl shadow-sm">
        <h4 class="text-lg font-semibold text-blue-700 mb-3">ข้อมูลทั่วไป</h4>
        <div class="space-y-2 text-gray-700">
          <p><strong>เปิดบริการ:</strong> ${shop.openingDays || "ไม่ระบุ"}</p>
          <p><strong>เวลาทำการ:</strong> ${shop.openTime || "-"} - ${shop.closeTime || "-"} น.</p>
          <p><strong>บริเวณที่ร้านอยู่:</strong> ${shop.area || "ไม่ระบุ"}</p>
        </div>
      </div>

      <!-- การติดต่อ -->
      <div class="bg-green-50 p-4 rounded-xl shadow-sm">
        <h4 class="text-lg font-semibold text-green-700 mb-3">การติดต่อ</h4>
        <div class="flex flex-col md:flex-row gap-3">
          <a href="tel:${shop.phone}" class="flex-1 text-center bg-green-500 hover:bg-green-600 text-white py-3 rounded-xl font-medium transition-colors">โทร: ${shop.phone || "ไม่ระบุ"}</a>
          <a href="#" class="flex-1 text-center bg-gray-700 hover:bg-gray-800 text-white py-3 rounded-xl font-medium transition-colors">${shop.contactMore || "ไม่ระบุ"}</a>
        </div>
      </div>

      <!-- บริการหลัก -->
      <div class="bg-yellow-50 p-4 rounded-xl shadow-sm">
        <h4 class="text-lg font-semibold text-yellow-700 mb-3">บริการหลัก</h4>
        <div class="flex flex-wrap gap-2">${servicesHtml}</div>
      </div>

      <!-- ที่อยู่ -->
      <div class="bg-gray-50 p-4 rounded-xl shadow-sm">
        <h4 class="text-lg font-semibold text-gray-800 mb-3">ที่อยู่</h4>
        <p class="text-gray-600">${address}</p>
      </div>
    </div>
  `;

  shopDrawer.classList.remove("hidden");
  setTimeout(() => {
    shopDrawer.classList.remove("translate-x-full");
    isDrawerOpening = false;
  }, 100);
}


const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", () => {
  isAdminLoggedIn = false;
  adminDashboard.classList.add("hidden");
  adminLogin.classList.remove("hidden");
  openUserMode(); // กลับไปโหมดผู้ใช้
});

document
  .getElementById("closeDrawer")
  .addEventListener("click", () => closeDrawer());
function closeDrawer() {
  shopDrawer.classList.add("translate-x-full");
  setTimeout(() => shopDrawer.classList.add("hidden"), 100);
}
document.addEventListener("click", (e) => {
  if (!shopDrawer.classList.contains("hidden") && !isDrawerOpening) {
    if (!shopDrawer.contains(e.target) && !e.target.closest(".shop-card"))
      closeDrawer();
  }
});

// --- Modal Show/Hide
function showErrorModal(message) {
  const modalMsg = document.getElementById("errorMessage");
  if (modalMsg) modalMsg.textContent = message;
  errorModal?.classList.remove("hidden");
}
