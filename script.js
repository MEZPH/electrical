// دالة تصدير البيانات من LocalStorage إلى ملف CSV
function exportPrescriptions() {
    let prescriptions = JSON.parse(localStorage.getItem('prescriptions') || '[]');
    let rows = [];
    // رأس الجدول
    rows.push(['اسم العميل', 'رقم الموبايل', 'نوع الروشتة', 'اسم الصنف', 'الكمية', 'الوحدة', 'السعر', 'المستلم']);
    prescriptions.forEach(p => {
        p.items.forEach(item => {
            rows.push([
                p.name,
                p.mobile,
                p.type,
                item.name,
                item.qty,
                item.unit,
                item.price,
                p.receiver
            ]);
        });
    });
    // تحويل إلى CSV
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF" + rows.map(e => e.join(",")).join("\n");
    // إنشاء رابط وتحميل الملف
    let link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "prescriptions.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
// ...existing code...
// عناصر الواجهة الرئيسية
const addBtn = document.getElementById('add-prescription-btn');
const viewBtn = document.getElementById('view-prescriptions-btn');
const formSection = document.getElementById('form-section');
const listSection = document.getElementById('list-section');
const mainMenu = document.getElementById('main-menu');

// إظهار نموذج تسجيل الروشتة
addBtn.onclick = () => {
    mainMenu.style.display = 'none';
    listSection.style.display = 'none';
    renderForm();
    formSection.style.display = 'block';
};

// إظهار قائمة الروشتات
viewBtn.onclick = () => {
    mainMenu.style.display = 'none';
    formSection.style.display = 'none';
    renderList();
    listSection.style.display = 'block';
};

// العودة للرئيسية
function backToMain() {
    formSection.style.display = 'none';
    listSection.style.display = 'none';
    mainMenu.style.display = 'block';
}

// تحقق من الاسم الثلاثي العربي فقط
function validateArabicName(name) {
    const arabicRegex = /^[\u0621-\u064A]{2,}(\s[\u0621-\u064A]{2,}){2}$/;
    return arabicRegex.test(name.trim());
}

// تحقق من رقم الموبايل
function validateMobile(mobile) {
    return /^01\d{9}$/.test(mobile);
}

// نموذج تسجيل الروشتة
function renderForm() {
    let html = `<form id="prescription-form">
        <label>اسم العميل الثلاثي</label>
        <input type="text" id="client-name" required placeholder="مثال: محمد أحمد علي">
        <span id="name-error" style="color:red;display:none;">يجب إدخال اسم ثلاثي بأحرف عربية فقط</span>

        <label>رقم الموبايل</label>
        <input type="text" id="client-mobile" required placeholder="مثال: 01012345678" maxlength="11">
        <span id="mobile-error" style="color:red;display:none;">رقم غير صحيح</span>

        <label>نوع الروشتة</label>
        <select id="prescription-type">
            <option value="عادية">روشتة عادية</option>
            <option value="علاج شهري">علاج شهري</option>
        </select>

        <label>الأصناف والكميات</label>
        <div id="items-section"></div>
        <button type="button" class="add-item-btn">➕ إضافة صنف</button>

        <label>اسم مستلم الروشتة</label>
        <input type="text" id="receiver-name" required placeholder="اسم المستلم">

        <button type="submit">حفظ</button>
        <button type="button" onclick="backToMain()">رجوع</button>
        <div id="form-message"></div>
    </form>`;
    formSection.innerHTML = html;
        globalItems = [];
        renderItemsTable();
        document.querySelector('.add-item-btn').onclick = () => {
            globalItems.push({name:'',unit:'علبة',qty:'',price:'', delivered:''});
            renderItemsTable();
        };
        document.getElementById('prescription-form').onsubmit = function(e) {
            e.preventDefault();
            // تحقق من صحة البيانات
            const name = document.getElementById('client-name').value;
            const mobile = document.getElementById('client-mobile').value;
            const type = document.getElementById('prescription-type').value;
            const receiver = document.getElementById('receiver-name').value;
            let valid = true;
            if (!validateArabicName(name)) {
                document.getElementById('name-error').style.display = 'block';
                valid = false;
            } else {
                document.getElementById('name-error').style.display = 'none';
            }
            if (!validateMobile(mobile)) {
                document.getElementById('mobile-error').style.display = 'block';
                valid = false;
            } else {
                document.getElementById('mobile-error').style.display = 'none';
            }
            // تحقق من الأصناف
            for (let i=0; i<globalItems.length; i++) {
                if (!globalItems[i].name || !globalItems[i].qty || !globalItems[i].unit || !globalItems[i].price) {
                    document.getElementById('form-message').innerHTML = '<span style="color:red">يرجى إدخال جميع بيانات الأصناف</span>';
                    valid = false;
                    break;
                }
            }
            if (!receiver.trim()) {
                document.getElementById('form-message').innerHTML = '<span style="color:red">يرجى إدخال اسم المستلم</span>';
                valid = false;
            }
            if (!valid) return;
            // حفظ البيانات محليًا
            let prescriptions = JSON.parse(localStorage.getItem('prescriptions') || '[]');
            let newData = {name, mobile, type, items: globalItems, receiver};
            prescriptions.push(newData);
            localStorage.setItem('prescriptions', JSON.stringify(prescriptions));
            document.getElementById('form-message').innerHTML = '<span class="success-message">تم حفظ البيانات بنجاح</span>';
            // إرسال البيانات إلى Google Sheets عبر Apps Script Webhook
            sendToGoogleSheet(newData);
            setTimeout(backToMain, 1200);
        };
}

// رسم الأصناف كجدول
function renderItemsTable(items) {
    let html = `<table class="items-table">
        <thead>
            <tr>
                <th>م</th>
                <th>اسم الصنف</th>
                <th>الكمية المطلوبة</th>
                <th>الوحدة</th>
                <th>سعر الوحدة (جنيه)</th>
                <th>الإجمالي</th>
                <th>الكمية المستلمة</th>
                <th>حذف</th>
            </tr>
        </thead>
        <tbody>`;
    globalItems.forEach((item, idx) => {
        html += `<tr>
            <td>${idx+1}</td>
            <td><input type="text" value="${item.name}" data-idx="${idx}" data-key="name" class="item-input"></td>
            <td><input type="number" min="1" value="${item.qty}" data-idx="${idx}" data-key="qty" class="item-input"></td>
            <td>
                <select data-idx="${idx}" data-key="unit" class="item-select">
                    <option value="قرص" ${item.unit==='قرص'?'selected':''}>قرص</option>
                    <option value="علبة" ${item.unit==='علبة'?'selected':''}>علبة</option>
                    <option value="قلم" ${item.unit==='قلم'?'selected':''}>قلم</option>
                </select>
            </td>
            <td><input type="number" min="0" value="${item.price}" data-idx="${idx}" data-key="price" class="item-input"></td>
            <td><span id="total-${idx}">${item.qty && item.price ? (+item.qty)*(+item.price) : 0}</span> جنيه</td>
            <td><input type="number" min="0" value="${item.delivered || ''}" data-idx="${idx}" data-key="delivered" class="item-input" placeholder="كمية مستلمة"></td>
            <td><button type="button" class="remove-item-btn" onclick="removeItemTable(${idx})">🗑️</button></td>
        </tr>`;
    });
    html += `</tbody></table>`;
    document.getElementById('items-section').innerHTML = html;
    // إضافة مستمعات الأحداث للحقول
    document.querySelectorAll('.item-input').forEach(input => {
        input.addEventListener('input', function(e) {
            const idx = +this.dataset.idx;
            const key = this.dataset.key;
            let value = this.value;
            // منع إدخال كمية مستلمة أكبر من المطلوبة
            if (key === 'delivered') {
                let qty = +globalItems[idx].qty;
                if (+value > qty) {
                    value = qty;
                    this.value = qty;
                }
            }
            globalItems[idx][key] = value;
            if (key === 'qty' || key === 'price') {
                document.getElementById(`total-${idx}`).textContent = globalItems[idx].qty && globalItems[idx].price ? (+globalItems[idx].qty)*(+globalItems[idx].price) : 0;
            }
        });
    });
    document.querySelectorAll('.item-select').forEach(select => {
        select.addEventListener('change', function(e) {
            const idx = +this.dataset.idx;
            const key = this.dataset.key;
            globalItems[idx][key] = this.value;
        });
    });
}

// تحديث بيانات الصنف في الجدول
window.updateItemTable = function(idx, key, value) {
    // لم يعد هناك حاجة لهذه الدالة، التحديث يتم مباشرة عبر الأحداث
};

// حذف صنف من الجدول
window.removeItemTable = function(idx) {
    globalItems.splice(idx, 1);
    renderItemsTable();
};

// رسم قائمة الروشتات
function renderList() {
    let prescriptions = JSON.parse(localStorage.getItem('prescriptions') || '[]');
    let html = `<div style="display:flex;align-items:center;gap:10px;margin-bottom:18px;">
        <input type="text" id="search-name" placeholder="بحث باسم العميل..." style="flex:1;padding:10px 14px;border-radius:8px;border:1px solid #cbe2ff;font-size:1.08em;">
        <button id="refresh-list-btn" style="padding:10px 22px;border-radius:8px;background:#2d6cdf;color:#fff;font-weight:bold;font-size:1em;">تحديث</button>
    </div>
    <ul class="prescription-list" id="prescription-list-ul">`;
    prescriptions.forEach((p, idx) => {
        // حساب حالة الاستلام لكل روشتة
        let totalQty = 0, totalDelivered = 0, allZero = true;
        p.items.forEach(item => {
            let qty = +item.qty || 0;
            let delivered = +item.delivered || 0;
            totalQty += qty;
            totalDelivered += delivered;
            if (delivered > 0) allZero = false;
        });
        let color = '';
        if (totalDelivered >= totalQty && totalQty > 0) {
            color = 'background:#e6ffe6;color:#1a7f1a;font-weight:bold;'; // أخضر
        } else if (allZero || totalDelivered === 0) {
            color = 'background:#ffe6e6;color:#d32f2f;font-weight:bold;'; // أحمر
        } else {
            color = 'background:#fffbe6;color:#bfa600;font-weight:bold;'; // أصفر
        }
        html += `<li data-idx="${idx}" class="prescription-item" style="${color};display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="flex:1;">${p.name}</span>
            <button class="delete-prescription-btn" data-idx="${idx}" style="background:#e64b4b;color:#fff;border:none;border-radius:8px;padding:6px 16px;font-size:1em;cursor:pointer;">حذف</button>
        </li>`;
    });
    html += '</ul>';
    html += '<button onclick="backToMain()" style="margin-top:18px;background:#2d6cdf;">رجوع للرئيسية</button>';
    listSection.innerHTML = html;
    // إضافة خاصية البحث
    document.getElementById('search-name').addEventListener('input', function() {
        let val = this.value.trim();
        let ul = document.getElementById('prescription-list-ul');
        Array.from(ul.children).forEach(li => {
            if (li.textContent.includes(val) || val === '') {
                li.style.display = '';
            } else {
                li.style.display = 'none';
            }
        });
    });
    // زر تحديث لإظهار جميع الأسماء
    document.getElementById('refresh-list-btn').onclick = function() {
        document.getElementById('search-name').value = '';
        let ul = document.getElementById('prescription-list-ul');
        Array.from(ul.children).forEach(li => {
            li.style.display = '';
        });
    };
    // إضافة حدث الضغط على العنصر (عرض التفاصيل)
    Array.from(document.getElementsByClassName('prescription-item')).forEach(li => {
        li.querySelector('span').onclick = function() {
            showDetails(li.dataset.idx);
        };
    });
    // نافذة تأكيد مخصصة
    function showConfirm(msg, onYes, onNo) {
        let modal = document.createElement('div');
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100vw';
        modal.style.height = '100vh';
        modal.style.background = 'rgba(0,0,0,0.18)';
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        modal.style.zIndex = '9999';
        let box = document.createElement('div');
        box.style.background = '#fff';
        box.style.padding = '32px 28px';
        box.style.borderRadius = '18px';
        box.style.boxShadow = '0 4px 24px rgba(44,108,223,0.13)';
        box.style.textAlign = 'center';
        box.style.minWidth = '320px';
        box.innerHTML = `<div style="font-size:1.18em;color:#2d6cdf;font-weight:bold;margin-bottom:18px;">${msg}</div>`;
        let yesBtn = document.createElement('button');
        yesBtn.textContent = 'نعم، احذف';
        yesBtn.style.background = '#e64b4b';
        yesBtn.style.color = '#fff';
        yesBtn.style.border = 'none';
        yesBtn.style.borderRadius = '10px';
        yesBtn.style.padding = '10px 28px';
        yesBtn.style.fontSize = '1em';
        yesBtn.style.margin = '0 12px';
        yesBtn.style.cursor = 'pointer';
        let noBtn = document.createElement('button');
        noBtn.textContent = 'إلغاء';
        noBtn.style.background = '#2d6cdf';
        noBtn.style.color = '#fff';
        noBtn.style.border = 'none';
        noBtn.style.borderRadius = '10px';
        noBtn.style.padding = '10px 28px';
        noBtn.style.fontSize = '1em';
        noBtn.style.margin = '0 12px';
        noBtn.style.cursor = 'pointer';
        box.appendChild(yesBtn);
        box.appendChild(noBtn);
        modal.appendChild(box);
        document.body.appendChild(modal);
        yesBtn.onclick = function() {
            document.body.removeChild(modal);
            onYes();
        };
        noBtn.onclick = function() {
            document.body.removeChild(modal);
            if (onNo) onNo();
        };
    }
    Array.from(document.getElementsByClassName('delete-prescription-btn')).forEach(btn => {
        btn.onclick = function(e) {
            e.stopPropagation();
            let idx = +this.dataset.idx;
            let prescriptions = JSON.parse(localStorage.getItem('prescriptions') || '[]');
            showConfirm('هل أنت متأكد من حذف هذا العميل؟', function() {
                prescriptions.splice(idx, 1);
                localStorage.setItem('prescriptions', JSON.stringify(prescriptions));
                renderList();
            });
        };
    });
}

// عرض تفاصيل الروشتة
window.showDetails = function(idx) {
    let prescriptions = JSON.parse(localStorage.getItem('prescriptions') || '[]');
    let p = prescriptions[idx];
    let totalAll = 0;
    let html = `<div class="details" id="pdf-details">
        <button id="print-btn" style="margin-bottom:18px;background:#2d6cdf;color:#fff;padding:8px 22px;border-radius:8px;font-weight:bold;font-size:1em;">🖨️ طباعة</button>
        <div class="info-card">
            <div class="info-row"><span class="info-icon">👤</span><span class="info-label">اسم العميل:</span> <span class="info-value">${p.name}</span></div>
            <div class="info-row"><span class="info-icon">📱</span><span class="info-label">رقم الموبايل:</span> <span class="info-value">${p.mobile}</span></div>
            <div class="info-row"><span class="info-icon">📝</span><span class="info-label">نوع الروشتة:</span> <span class="info-value">${p.type}</span></div>
            <div class="info-row"><span class="info-icon">🤝</span><span class="info-label">اسم المستلم:</span> <span class="info-value">${p.receiver}</span></div>
        </div>
        <h3 style="color:#2d6cdf;text-align:right;margin-top:24px;">الأصناف:</h3>
        <table class="items-table" style="margin-bottom:16px;">
            <thead>
                <tr>
                    <th>م</th>
                    <th>اسم الصنف</th>
                    <th>الكمية المطلوبة</th>
                    <th>الوحدة</th>
                    <th>سعر الوحدة (جنيه)</th>
                    <th>الإجمالي</th>
                    <th>الكمية المستلمة</th>
                    <th>الحالة</th>
                </tr>
            </thead>
            <tbody>`;
    p.items.forEach((item, i) => {
        let total = (+item.qty) * (+item.price);
        totalAll += total;
        let delivered = item.delivered ? +item.delivered : 0;
        let qty = +item.qty;
        let status = '';
        if (delivered === qty) {
            status = '<span style="color:green;font-weight:bold;">تم التسليم</span>';
        } else if (delivered === 0) {
            status = '<span style="color:red;font-weight:bold;">لم يتم التسليم</span>';
        } else if (delivered > qty) {
            status = `<span style="color:red;font-weight:bold;">خطأ: المستلمة أكبر من المطلوبة</span>`;
        } else {
            status = `<span style="color:orange;font-weight:bold;">باقي ${qty - delivered}</span>`;
        }
        html += `<tr>
            <td>${i+1}</td>
            <td>${item.name}</td>
            <td>${item.qty}</td>
            <td>${item.unit}</td>
            <td>${item.price} جنيه</td>
            <td>${total} جنيه</td>
            <td><input type="number" min="0" max="${qty}" value="${delivered}" data-idx="${i}" class="delivered-input" style="width:70px;"></td>
            <td id="status-${i}">${status}</td>
        </tr>`;
    });
    html += `</tbody></table>
        <div style="text-align:left;font-weight:bold;color:#2d6cdf;font-size:1.1em;">إجمالي جميع الأصناف: ${totalAll} جنيه</div>
        <button onclick="renderList()" style="margin-top:18px;">رجوع للقائمة</button>
        <button onclick="backToMain()" style="margin-top:18px;margin-right:12px;background:#2d6cdf;">رجوع للرئيسية</button>
        <button id="save-delivered-btn" style="margin-top:18px;margin-right:12px;background:#2d6cdf;">حفظ الكميات المستلمة</button>
    </div>`;
    listSection.innerHTML = html;
    // زر الطباعة
    document.getElementById('print-btn').onclick = function() {
        // نافذة اختيار نوع الطباعة
        let modal = document.createElement('div');
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100vw';
        modal.style.height = '100vh';
        modal.style.background = 'rgba(0,0,0,0.18)';
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        modal.style.zIndex = '9999';
        let box = document.createElement('div');
        box.style.background = '#fff';
        box.style.padding = '32px 28px';
        box.style.borderRadius = '18px';
        box.style.boxShadow = '0 4px 24px rgba(44,108,223,0.13)';
        box.style.textAlign = 'center';
        box.style.minWidth = '320px';
        box.innerHTML = `<div style="font-size:1.18em;color:#2d6cdf;font-weight:bold;margin-bottom:18px;">اختر نوع الطباعة</div>`;
        let formBtn = document.createElement('button');
        formBtn.textContent = 'طباعة النموذج';
        formBtn.style.background = '#2d6cdf';
        formBtn.style.color = '#fff';
        formBtn.style.border = 'none';
        formBtn.style.borderRadius = '10px';
        formBtn.style.padding = '10px 28px';
        formBtn.style.fontSize = '1em';
        formBtn.style.margin = '0 12px';
        formBtn.style.cursor = 'pointer';
        let missingBtn = document.createElement('button');
        missingBtn.textContent = 'طباعة النواقص';
        missingBtn.style.background = '#e64b4b';
        missingBtn.style.color = '#fff';
        missingBtn.style.border = 'none';
        missingBtn.style.borderRadius = '10px';
        missingBtn.style.padding = '10px 28px';
        missingBtn.style.fontSize = '1em';
        missingBtn.style.margin = '0 12px';
        missingBtn.style.cursor = 'pointer';
        box.appendChild(formBtn);
        box.appendChild(missingBtn);
        modal.appendChild(box);
        document.body.appendChild(modal);
        formBtn.onclick = function() {
            document.body.removeChild(modal);
            printClientForm(p);
        };
        missingBtn.onclick = function() {
            document.body.removeChild(modal);
            printClientMissing(p);
        };
    };

    // دالة طباعة النموذج الكامل
    function printClientForm(p) {
        let win = window.open('', '', 'width=900,height=700');
        let html = `<html><head><title>طباعة النموذج</title><style>
            body{font-family:'Cairo',Tahoma,Arial;direction:rtl;padding:32px;background:#fff;}
            .clinic-title{font-size:2.6em;font-weight:bold;color:#2d6cdf;text-align:center;margin-bottom:0px;margin-top:16px;letter-spacing:1px;}
            .contract{font-size:1.5em;color:#444;text-align:center;margin-bottom:32px;}
            .client-info{font-size:2em;font-weight:bold;color:#222;text-align:center;margin-bottom:12px;}
            .presc-type{font-size:1.7em;font-weight:bold;color:#2d6cdf;text-align:center;margin-bottom:28px;}
            table{width:100%;border-collapse:collapse;margin-top:18px;box-shadow:0 2px 12px #eee;}
            th{background:#2d6cdf;color:#fff;font-size:1.3em;padding:18px 0;}
            td{font-size:1.2em;padding:14px 0;background:#fafcff;}
            th,td{border:1.5px solid #b5d3ff;text-align:center;}
            .total{font-size:1.5em;font-weight:bold;color:#2d6cdf;text-align:left;margin-top:24px;}
        </style></head><body>`;
        html += `<div class="clinic-title">صيدلية الدكتور محمود عزت</div>`;
        html += `<div class="contract">تعاقد الكهرباء</div>`;
        html += `<div class="client-info">${p.name}</div>`;
        html += `<div class="presc-type">${p.type}</div>`;
        html += `<table><thead><tr><th>م</th><th>اسم الصنف</th><th>الكمية المطلوبة</th><th>الوحدة</th><th>سعر الوحدة</th><th>الإجمالي</th><th>الكمية المستلمة</th></tr></thead><tbody>`;
        let totalAll = 0;
        p.items.forEach((item,i)=>{
            let qty = +item.qty;
            let total = qty * (+item.price);
            totalAll += total;
            html += `<tr><td>${i+1}</td><td>${item.name}</td><td>${qty}</td><td>${item.unit}</td><td>${item.price}</td><td>${total}</td><td>${qty}</td></tr>`;
        });
        html += `</tbody></table>`;
        html += `<div class='total'>إجمالي جميع الأصناف: ${totalAll} جنيه</div>`;
        html += `</body></html>`;
        win.document.write(html);
        win.document.close();
        win.print();
    }

    // دالة طباعة النواقص
    function printClientMissing(p) {
        let win = window.open('', '', 'width=900,height=700');
        let html = `<html><head><title>طباعة النواقص</title><style>
            body{font-family:'Cairo',Tahoma,Arial;direction:rtl;padding:32px;background:#fff;}
            .clinic-title{font-size:2.6em;font-weight:bold;color:#e64b4b;text-align:center;margin-bottom:0px;margin-top:16px;letter-spacing:1px;}
            .contract{font-size:1.5em;color:#444;text-align:center;margin-bottom:32px;}
            .client-info{font-size:2em;font-weight:bold;color:#222;text-align:center;margin-bottom:12px;}
            .presc-type{font-size:1.7em;font-weight:bold;color:#e64b4b;text-align:center;margin-bottom:28px;}
            table{width:100%;border-collapse:collapse;margin-top:18px;box-shadow:0 2px 12px #eee;}
            th{background:#e64b4b;color:#fff;font-size:1.3em;padding:18px 0;}
            td{font-size:1.2em;padding:14px 0;background:#fafcff;}
            th,td{border:1.5px solid #f5b5b5;text-align:center;}
            .remain{color:#e64b4b;font-weight:bold;font-size:1.2em;}
        </style></head><body>`;
        html += `<div class="clinic-title">صيدلية الدكتور محمود عزت</div>`;
        html += `<div class="contract">تعاقد الكهرباء</div>`;
        html += `<div class="client-info">${p.name}</div>`;
        html += `<div class="presc-type">${p.type}</div>`;
        html += `<table><thead><tr><th>م</th><th>اسم الصنف</th><th>الكمية المطلوبة</th><th>الوحدة</th><th>الكمية المستلمة</th><th>المتبقي</th></tr></thead><tbody>`;
        let count = 0;
        p.items.forEach((item,i)=>{
            let qty = +item.qty;
            let delivered = +item.delivered||0;
            if (delivered < qty) {
                count++;
                html += `<tr><td>${count}</td><td>${item.name}</td><td>${qty}</td><td>${item.unit}</td><td>${delivered}</td><td class='remain'>${qty-delivered}</td></tr>`;
            }
        });
        if (count === 0) {
            html += `<tr><td colspan="6" style="color:green;font-weight:bold;font-size:1.3em;">لا يوجد نواقص لهذا العميل</td></tr>`;
        }
        html += `</tbody></table>`;
        html += `</body></html>`;
        win.document.write(html);
        win.document.close();
        win.print();
    }
    // تعديل الكمية المستلمة وحفظها
    document.querySelectorAll('.delivered-input').forEach(input => {
        input.addEventListener('input', function(e) {
            const idx2 = +this.dataset.idx;
            let prescriptions = JSON.parse(localStorage.getItem('prescriptions') || '[]');
            let qty = +prescriptions[idx].items[idx2].qty;
            let delivered = +this.value;
            // منع إدخال كمية أكبر من المطلوبة
            if (delivered > qty) {
                this.value = qty;
                delivered = qty;
            }
            prescriptions[idx].items[idx2].delivered = this.value;
            // تحديث الحالة فقط (بدون حفظ)
            let status = '';
            if (delivered === qty) {
                status = '<span style="color:green;font-weight:bold;">تم التسليم</span>';
            } else if (delivered === 0) {
                status = '<span style="color:red;font-weight:bold;">لم يتم التسليم</span>';
            } else if (delivered > qty) {
                status = `<span style="color:red;font-weight:bold;">خطأ: المستلمة أكبر من المطلوبة</span>`;
            } else {
                status = `<span style="color:orange;font-weight:bold;">باقي ${qty - delivered}</span>`;
            }
            document.getElementById(`status-${idx2}`).innerHTML = status;
        });
    });
    document.getElementById('save-delivered-btn').onclick = function() {
        // حفظ جميع الكميات المستلمة عند الضغط على زر الحفظ
        let prescriptions = JSON.parse(localStorage.getItem('prescriptions') || '[]');
        let inputs = document.querySelectorAll('.delivered-input');
        inputs.forEach(input => {
            const idx2 = +input.dataset.idx;
            let delivered = +input.value;
            prescriptions[idx].items[idx2].delivered = delivered;
        });
        localStorage.setItem('prescriptions', JSON.stringify(prescriptions));
        // تحديث بيانات العميل في الذاكرة مباشرة
        p.items.forEach((item, i) => {
            item.delivered = prescriptions[idx].items[i].delivered;
        });
        showToast('تم حفظ الكميات المستلمة بنجاح!');
    };
    // دالة عرض رسالة نجاح بشكل جميل
    function showToast(msg) {
        let toast = document.createElement('div');
        toast.textContent = msg;
        toast.style.position = 'fixed';
        toast.style.bottom = '32px';
        toast.style.left = '50%';
        toast.style.transform = 'translateX(-50%)';
        toast.style.background = 'linear-gradient(90deg,#2d6cdf,#4bb7e6)';
        toast.style.color = '#fff';
        toast.style.padding = '16px 32px';
        toast.style.borderRadius = '18px';
        toast.style.fontSize = '1.15em';
        toast.style.fontWeight = 'bold';
        toast.style.boxShadow = '0 4px 16px rgba(44,108,223,0.13)';
        toast.style.zIndex = '9999';
        toast.style.opacity = '0.97';
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.transition = 'opacity 0.5s';
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 500);
        }, 1800);
    }
};
