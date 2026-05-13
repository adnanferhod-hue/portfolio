const App = {
    currentSection: 'dashboard',
    data: {
        orders: [],
        designs: [],
        purchases: [],
        manufacturing: [],
        installation: []
    },

    async init() {
        this.applySettings();
        this.bindEvents();
    },

    async applySettings() {
        const settings = await this.fetchData('settings');
        if (settings) {
            // App Name
            if (settings.app_name) {
                document.getElementById('appBrandName').innerText = settings.app_name;
                document.title = settings.app_name + ' | إدارة مصنع الأخشاب';
            }
            // Logo
            if (settings.app_logo) {
                const logoElements = [document.getElementById('headerLogo'), document.getElementById('loginLogo')];
                logoElements.forEach(el => {
                    if (!el) return;
                    if (settings.app_logo_type === 'image') {
                        el.parentElement.innerHTML = `<img src="/uploads/${settings.app_logo}" id="${el.id}" style="width:100%; height:100%; object-fit:contain; border-radius:inherit;">`;
                    } else {
                        el.className = settings.app_logo;
                    }
                });
            }
            // Marquee
            if (settings.marquee_text) {
                document.getElementById('marqueeText').innerText = settings.marquee_text;
            }
            // Login
            if (settings.login_title) document.getElementById('loginTitle').innerText = settings.login_title;
            if (settings.login_subtitle) document.getElementById('loginSubtitle').innerText = settings.login_subtitle;
        }
    },

    bindEvents() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const section = btn.getAttribute('data-section');
                this.switchSection(section);
            });
        });
    },

    async switchSection(section) {
        this.currentSection = section;
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-section') === section);
        });

        const mainView = document.getElementById('mainView');
        mainView.innerHTML = '<div class="loader-container"><div class="loader"></div></div>';

        switch(section) {
            case 'dashboard': await this.loadDashboard(); break;
            case 'orders': await this.renderOrders(); break;
            case 'design': await this.renderDesign(); break;
            case 'purchases': await this.renderPurchases(); break;
            case 'manufacturing': await this.renderManufacturing(); break;
            case 'installation': await this.renderInstallation(); break;
            case 'users': await this.renderUsers(); break;
            case 'settings': await this.renderSettings(); break;
        }
    },

    // --- API Interactions ---
    async fetchData(endpoint) {
        if (!window.Auth.token) return [];
        try {
            const res = await fetch(`/api/${endpoint}`, {
                headers: { 'Authorization': `Bearer ${window.Auth.token}` }
            });
            if (res.ok) return await res.json();
            return [];
        } catch (err) {
            console.error('Fetch error:', err);
            return []; // Fallback to empty if server not ready
        }
    },

    async updateStats() {
        const inManufacturing = this.data.manufacturing.filter(m => m.status !== 'تم التسليم').length;
        const totalPurchases = this.data.purchases.reduce((sum, p) => sum + (p.price * p.quantity), 0);
        const completedOrders = this.data.orders.filter(o => o.inst_status === 'مكتمل').length;

        document.querySelector('#statOrders .value').innerText = this.data.orders.length;
        document.querySelector('#statManufacturing .value').innerText = inManufacturing;
        document.querySelector('#statPurchases .value').innerText = `${totalPurchases.toFixed(0)} ر.س`;
        document.querySelector('#statFavs .value').innerText = completedOrders;
        document.querySelector('#statFavs h3').innerText = 'طلبات مكتملة';
        document.querySelector('#statFavs .stat-icon i').className = 'fas fa-check-double';
    },

    showToast(msg) {
        const toast = document.getElementById('toast');
        toast.innerText = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    },

    // --- Dashboard ---
    async loadDashboard() {
        // Load all data for stats
        this.data.orders = await this.fetchData('orders');
        this.data.purchases = await this.fetchData('purchases');
        this.data.manufacturing = await this.fetchData('manufacturing');
        
        this.updateStats();

        const mainView = document.getElementById('mainView');
        mainView.innerHTML = `
            <div class="dashboard-welcome">
                <h2 class="section-title"><i class="fas fa-chart-line"></i> ملخص النظام</h2>
                <div class="welcome-card glass">
                    <div class="welcome-text">
                        <h3>مرحباً بك مجدداً، ${window.Auth.user?.name || 'مستخدم'}</h3>
                        <p>نظام سند جاهز لمساعدتك في إدارة عمليات المصنع اليومية.</p>
                    </div>
                </div>
                
                <div class="recent-activity" style="margin-top: 2rem;">
                    <h3>الطلبات الأخيرة</h3>
                    <div class="data-list">
                        ${this.data.orders.slice(0, 3).map(o => `
                            <div class="data-item">
                                <div class="item-main">
                                    <div class="logo-icon-sm" style="background: ${o.inst_status === 'مكتمل' ? '#10b981' : '#2D9C6A'}"><i class="fas fa-file-invoice"></i></div>
                                    <div class="item-info">
                                        <h4>${o.order_number}</h4>
                                        <p>${o.client_name} - ${o.inst_status || 'نشط'}</p>
                                    </div>
                                </div>
                                <div class="badge ${o.inst_status === 'مكتمل' ? 'badge-success' : (o.inst_status === 'معلق' ? 'badge-warning' : '')}">${o.inst_status || 'نشط'}</div>
                            </div>
                        `).join('') || '<p>لا توجد طلبات أخيرة</p>'}
                    </div>
                </div>
            </div>
        `;
    },

    // --- Orders Section ---
    async renderOrders() {
        this.data.orders = await this.fetchData('orders');
        const mainView = document.getElementById('mainView');
        mainView.innerHTML = `
            <h2 class="section-title"><i class="fas fa-file-invoice"></i> إدارة الطلبات</h2>
            <div class="form-row glass" style="padding: 1.5rem;">
                <div class="form-group"><label>رقم الطلب</label><input type="text" id="orderNum" value="ORD-${Math.floor(Math.random()*9000)+1000}"></div>
                <div class="form-group"><label>اسم العميل</label><input type="text" id="clientName"></div>
                <div class="form-group"><label>التاريخ</label><input type="date" id="orderDate" value="${new Date().toISOString().split('T')[0]}"></div>
                <div class="form-group"><label>رفع ملف PDF</label><input type="file" id="orderPdf" accept=".pdf"></div>
                <button class="btn-add" id="saveOrderBtn" style="grid-column: span 1;"><i class="fas fa-plus"></i> إضافة طلب</button>
            </div>
            <div class="data-list" id="ordersList">
                ${this.renderOrderItems()}
            </div>
        `;

        document.getElementById('saveOrderBtn').onclick = () => this.handleSaveOrder();
    },

    renderOrderItems() {
        if (this.data.orders.length === 0) return '<p class="text-center">لا توجد طلبات مسجلة</p>';
        return this.data.orders.map(o => `
            <div class="data-item">
                <div class="item-main">
                    <div class="logo-icon-sm"><i class="fas fa-file-alt"></i></div>
                    <div class="item-info">
                        <h4>${o.order_number}</h4>
                        <p>${o.client_name} | ${o.date} | <span class="badge ${o.inst_status === 'مكتمل' ? 'badge-success' : (o.inst_status === 'معلق' ? 'badge-warning' : '')}">${o.inst_status || 'بانتظار التركيب'}</span></p>
                    </div>
                </div>
                    <button class="btn-action" style="background:#f1f5f9; color:#475569;" onclick="App.viewOrderDetails(${o.id})" title="عرض التفاصيل">
                        <i class="fas fa-eye"></i>
                    </button>
                    ${o.pdf_path ? `
                        <a href="/uploads/${o.pdf_path}" target="_blank" class="btn-action" style="background:#e0f2fe; color:#0369a1; text-decoration:none;">
                            <i class="fas fa-file-pdf"></i>
                        </a>
                    ` : ''}
                    <button class="btn-action btn-fav ${o.is_favorite ? 'active' : ''}" onclick="App.toggleFavorite(${o.id})">
                        <i class="fas fa-star"></i>
                    </button>
                    <button class="btn-action btn-del" onclick="App.deleteOrder(${o.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    },

    async handleSaveOrder() {
        const order_number = document.getElementById('orderNum').value;
        const client_name = document.getElementById('clientName').value;
        const date = document.getElementById('orderDate').value;
        const fileInput = document.getElementById('orderPdf');

        if (!client_name) return this.showToast('يرجى إدخال اسم العميل');

        const formData = new FormData();
        formData.append('order_number', order_number);
        formData.append('client_name', client_name);
        formData.append('date', date);
        if (fileInput.files[0]) {
            formData.append('pdf', fileInput.files[0]);
        }

        try {
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${window.Auth.token}`
                },
                body: formData
            });
            if (res.ok) {
                this.showToast('تم حفظ الطلب مع الملف بنجاح');
                this.renderOrders();
                this.updateStats();
            }
        } catch (err) {
            this.showToast('خطأ في الاتصال بالخادم');
        }
    },

    async toggleFavorite(id) {
        try {
            const res = await fetch(`/api/orders/${id}/favorite`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${window.Auth.token}` }
            });
            if (res.ok) {
                this.showToast('تم تحديث المفضلة');
                this.renderOrders();
                this.updateStats();
            }
        } catch (err) {
            this.showToast('خطأ في الاتصال بالخادم');
        }
    },

    async deleteOrder(id) {
        if (!confirm('هل أنت متأكد من حذف هذا الطلب؟')) return;
        try {
            const res = await fetch(`/api/orders/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${window.Auth.token}` }
            });
            if (res.ok) {
                this.showToast('تم الحذف');
                this.renderOrders();
                this.updateStats();
            }
        } catch (err) {
            this.showToast('خطأ في الاتصال بالخادم');
        }
    },

    // --- Purchases Section ---
    async renderPurchases() {
        this.data.orders = await this.fetchData('orders');
        const mainView = document.getElementById('mainView');
        mainView.innerHTML = `
            <h2 class="section-title"><i class="fas fa-truck-loading"></i> إدارة المشتريات</h2>
            <div class="form-row glass" style="padding: 1.5rem;">
                <div class="form-group"><label>الطلب المرتبط</label>
                    <select id="purchOrderId" onchange="App.loadOrderPurchases(this.value)">
                        <option value="">اختر الطلب...</option>
                        ${this.data.orders.map(o => `<option value="${o.id}">${o.order_number}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group"><label>تاريخ الشراء</label><input type="date" id="purchDate" value="${new Date().toISOString().split('T')[0]}"></div>
                <div class="form-group"><label>نوع المادة / الصنف</label>
                    <select id="purchItem">
                        <option value="خشب">1- خشب</option>
                        <option value="شريط">2- شريط</option>
                        <option value="اكسسوارات">3- اكسسوارات</option>
                        <option value="مشتريات للمصنع">4- مشتريات للمصنع</option>
                        <option value="أخرى">أخرى...</option>
                    </select>
                </div>
                <div id="otherItemContainer" class="form-group" style="display:none;"><label>اسم المادة (أخرى)</label><input type="text" id="purchItemOther"></div>
                <div class="form-group"><label>الكمية</label><input type="number" id="purchQty" step="0.01" value="1"></div>
                <div class="form-group"><label>الوحدة</label><input type="text" id="purchUnit" placeholder="لوح، متر، حبة..."></div>
                <div class="form-group"><label>سعر الوحدة (ر.س)</label><input type="number" id="purchPrice" step="0.01"></div>
                <button class="btn-add" id="savePurchBtn"><i class="fas fa-plus"></i> إضافة للمشتريات</button>
            </div>
            <div id="orderPurchasesList" class="data-list">
                <p class="text-muted text-center">يرجى اختيار طلب لعرض مشترياته</p>
            </div>
        `;

        document.getElementById('purchItem').onchange = (e) => {
            document.getElementById('otherItemContainer').style.display = e.target.value === 'أخرى' ? 'block' : 'none';
        };

        document.getElementById('savePurchBtn').onclick = () => this.handleSavePurchase();
    },

    async loadOrderPurchases(orderId) {
        if (!orderId) {
            document.getElementById('orderPurchasesList').innerHTML = '<p class="text-muted text-center">يرجى اختيار طلب لعرض مشترياته</p>';
            return;
        }
        const details = await this.fetchData(`orders/${orderId}/details`);
        const listEl = document.getElementById('orderPurchasesList');
        
        if (details.purchases.length === 0) {
            listEl.innerHTML = '<p class="text-center">لا توجد مشتريات لهذا الطلب</p>';
            return;
        }

        listEl.innerHTML = `
            <h4 style="margin-bottom:15px; color:var(--primary);">مشتريات الطلب الحالية:</h4>
            ${details.purchases.map(p => `
                <div class="data-item">
                    <div class="item-main">
                        <div class="logo-icon-sm" style="background:#f1f5f9; color:var(--primary);"><i class="fas fa-shopping-basket"></i></div>
                        <div class="item-info">
                            <h4>${p.item_name}</h4>
                            <p>${p.purchase_date || ''} | ${p.quantity} ${p.unit} × ${p.price} ر.س | الإجمالي: ${(p.quantity * p.price).toFixed(2)} ر.س</p>
                        </div>
                    </div>
                    <div class="actions">
                        <button class="btn-action" style="background:#e0f2fe; color:#0369a1;" onclick="App.editPurchase(${JSON.stringify(p).replace(/"/g, '&quot;')})"><i class="fas fa-edit"></i></button>
                        <button class="btn-action btn-del" onclick="App.deletePurchase(${p.id}, ${p.order_id})"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
            `).join('')}
        `;
    },

    async handleSavePurchase() {
        const order_id = document.getElementById('purchOrderId').value;
        const item_cat = document.getElementById('purchItem').value;
        const item_other = document.getElementById('purchItemOther').value;
        const item_name = item_cat === 'أخرى' ? item_other : item_cat;

        const quantity = document.getElementById('purchQty').value;
        const unit = document.getElementById('purchUnit').value;
        const price = document.getElementById('purchPrice').value;
        const purchase_date = document.getElementById('purchDate').value;

        if (!order_id || !item_name || !quantity || !price) return this.showToast('يرجى ملء جميع الحقول');

        const res = await fetch('/api/purchases', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${window.Auth.token}` },
            body: JSON.stringify({ order_id, item_name, quantity, unit, price, purchase_date })
        });
        if (res.ok) {
            this.showToast('تمت إضافة المشتريات');
            this.loadOrderPurchases(order_id);
            // Reset fields
            document.getElementById('purchItem').value = 'خشب';
            document.getElementById('purchItemOther').value = '';
            document.getElementById('otherItemContainer').style.display = 'none';
            document.getElementById('purchQty').value = '1';
            document.getElementById('purchPrice').value = '';
        }
    },

    async editPurchase(p) {
        const newQty = prompt('الكمية الجديدة:', p.quantity);
        const newPrice = prompt('السعر الجديد (ر.س):', p.price);
        const newDate = prompt('تاريخ الشراء (YYYY-MM-DD):', p.purchase_date || '');
        if (newQty === null || newPrice === null) return;

        const res = await fetch(`/api/purchases/${p.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${window.Auth.token}` },
            body: JSON.stringify({ ...p, quantity: parseFloat(newQty), price: parseFloat(newPrice), purchase_date: newDate })
        });
        if (res.ok) {
            this.showToast('تم تحديث المشتريات');
            this.loadOrderPurchases(p.order_id);
        }
    },

    async deletePurchase(id, orderId) {
        if (!confirm('هل أنت متأكد من الحذف؟')) return;
        const res = await fetch(`/api/purchases/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${window.Auth.token}` }
        });
        if (res.ok) {
            this.showToast('تم الحذف');
            this.loadOrderPurchases(orderId);
        }
    },

    async viewOrderDetails(id) {
        const mainView = document.getElementById('mainView');
        mainView.innerHTML = '<div class="loader-container"><div class="loader"></div></div>';
        
        try {
            const res = await fetch(`/api/orders/${id}/details`, {
                headers: { 'Authorization': `Bearer ${window.Auth.token}` }
            });
            const d = await res.json();
            
            // Calculations
            const totalPurchasesCost = d.purchases.reduce((sum, p) => sum + (p.quantity * p.price), 0);
            
            const calcDays = (start, end) => {
                if (!start || !end) return '-';
                const s = new Date(start);
                const e = new Date(end);
                if (isNaN(s.getTime()) || isNaN(e.getTime())) return '-';
                
                // Calculate difference in days
                const diffTime = e.getTime() - s.getTime();
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
                
                if (diffDays < 0) return 'خطأ في التواريخ';
                if (diffDays === 0) return 'أقل من يوم';
                return `${diffDays} يوم`;
            };

            mainView.innerHTML = `
                <div class="details-page animate-in">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2rem;">
                        <h2 class="section-title" style="margin-bottom:0;"><i class="fas fa-file-invoice"></i> تفاصيل الطلب: ${d.order.order_number}</h2>
                        <div style="display:flex; gap:10px;">
                            <div class="glass" style="padding:10px 20px; border-radius:15px; background:var(--primary); color:white; font-weight:700;">
                                إجمالي المشتريات: ${totalPurchasesCost.toFixed(2)} ر.س
                            </div>
                            <button class="btn-add btn-outline" onclick="App.switchSection('orders')"><i class="fas fa-arrow-right"></i> عودة</button>
                        </div>
                    </div>

                    <div class="details-grid">
                        <!-- معلومات عامة -->
                        <div class="detail-section glass">
                            <h3><i class="fas fa-info-circle"></i> معلومات العميل</h3>
                            <p><strong>اسم العميل:</strong> ${d.order.client_name}</p>
                            <p><strong>التاريخ:</strong> ${d.order.date}</p>
                            ${d.order.pdf_path ? `<a href="/uploads/${d.order.pdf_path}" target="_blank" class="btn-add" style="margin-top:10px; background:#e11d48;"><i class="fas fa-file-pdf"></i> فتح ملف الأوردر (PDF)</a>` : '<p style="color:var(--text-muted);">لا يوجد ملف PDF</p>'}
                        </div>

                        <!-- المشتريات -->
                        <div class="detail-section glass">
                            <h3><i class="fas fa-shopping-cart"></i> المشتريات (${d.purchases.length})</h3>
                            <div class="mini-list">
                                ${d.purchases.length ? d.purchases.map(p => `
                                    <div class="mini-item">
                                        <span>${p.item_name} (${p.quantity} وحدة)</span>
                                        <span style="font-weight:700;">${(p.quantity * p.price).toFixed(2)} ر.س</span>
                                    </div>
                                `).join('') : '<p>لا توجد مشتريات مسجلة</p>'}
                                ${d.purchases.length ? `<div style="text-align:left; margin-top:10px; font-weight:800; color:var(--primary);">الإجمالي: ${totalPurchasesCost.toFixed(2)} ر.س</div>` : ''}
                            </div>
                        </div>

                        <!-- التصميم -->
                        <div class="detail-section glass">
                            <h3><i class="fas fa-ruler-combined"></i> التصميم</h3>
                            ${d.design ? `
                                <p><strong>الحالة:</strong> <span class="badge">${d.design.status}</span></p>
                                <p><strong>الوقت المستغرق:</strong> <span style="color:var(--secondary); font-weight:700;">${calcDays(d.design.start_datetime, d.design.end_datetime)}</span></p>
                                <p style="font-size:0.8rem; color:var(--text-muted);">الفترة: ${d.design.start_datetime} إلى ${d.design.end_datetime}</p>
                                ${d.design.file_path ? `<a href="/uploads/${d.design.file_path}" target="_blank" class="btn-add" style="margin-top:10px; background:#0891b2;"><i class="fas fa-cube"></i> ملف سكتش اب</a>` : ''}
                            ` : '<p>بانتظار البدء...</p>'}
                        </div>

                        <!-- التصنيع والتركيب -->
                        <div class="detail-section glass">
                            <h3><i class="fas fa-tools"></i> التصنيع والتركيب</h3>
                            <div style="display:grid; grid-template-columns:1fr; gap:15px;">
                                <div class="mini-card" style="background:#f1f5f9; padding:12px; border-radius:15px;">
                                    <h4 style="font-size:0.9rem; color:var(--primary); margin-bottom:5px;">مرحلة التصنيع</h4>
                                    ${d.manufacturing ? `
                                        <p>الحالة: ${d.manufacturing.status}</p>
                                        <p>المدة: <strong>${calcDays(d.manufacturing.start_datetime, d.manufacturing.end_datetime)}</strong></p>
                                    ` : 'غير محدد'}
                                </div>
                                <div class="mini-card" style="background:#f1f5f9; padding:12px; border-radius:15px;">
                                    <h4 style="font-size:0.9rem; color:var(--secondary); margin-bottom:5px;">مرحلة التركيب</h4>
                                    ${d.installation ? `
                                        <p>الحالة: <span class="badge ${d.installation.status === 'مكتمل' ? 'badge-success' : (d.installation.status === 'معلق' ? 'badge-warning' : '')}">${d.installation.status}</span></p>
                                        <p>المدة: <strong>${calcDays(d.installation.start_datetime, d.installation.end_datetime)}</strong></p>
                                        ${d.installation.status === 'معلق' ? `<p style="color:var(--error); font-size:0.8rem;">سبب التعليق: ${d.installation.pending_reason}</p>` : ''}
                                        <p style="font-size:0.8rem;">ملاحظات: ${d.installation.notes || 'لا يوجد'}</p>
                                        <div class="media-gallery">
                                            ${d.installation.media_paths ? d.installation.media_paths.split(',').map(m => {
                                                const ext = m.split('.').pop().toLowerCase();
                                                const isAdmin = window.Auth.user?.username === 'admin';
                                                let mediaHtml = '';
                                                if (['jpg','jpeg','png','gif','webp'].includes(ext)) {
                                                    mediaHtml = `<img src="/uploads/${m}" onclick="window.open('/uploads/${m}')">`;
                                                } else if (['mp4','webm','ogg'].includes(ext)) {
                                                    mediaHtml = `<video src="/uploads/${m}" onclick="window.open('/uploads/${m}')"></video>`;
                                                }
                                                return mediaHtml ? `
                                                    <div class="media-item">
                                                        ${mediaHtml}
                                                        ${isAdmin ? `<button class="btn-delete-media" onclick="App.deleteInstallationMedia(${d.order.id}, '${m}')"><i class="fas fa-times"></i></button>` : ''}
                                                    </div>
                                                ` : '';
                                            }).join('') : ''}
                                        </div>
                                    ` : 'غير محدد'}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } catch (err) {
            this.showToast('خطأ في تحميل تفاصيل الطلب');
        }
    },

    // --- Design Section ---
    async renderDesign() {
        this.data.orders = await this.fetchData('orders');
        const mainView = document.getElementById('mainView');
        mainView.innerHTML = `
            <h2 class="section-title"><i class="fas fa-ruler-combined"></i> قسم التصميم</h2>
            <div class="form-row glass" style="padding: 1.5rem;">
                <div class="form-group"><label>الطلب</label>
                    <select id="designOrderId">${this.data.orders.map(o => `<option value="${o.id}">${o.order_number}</option>`).join('')}</select>
                </div>
                <div class="form-group"><label>بداية التصميم</label><input type="date" id="designStart"></div>
                <div class="form-group"><label>نهاية التصميم</label><input type="date" id="designEnd"></div>
                <div class="form-group"><label>الحالة</label>
                    <select id="designStatus"><option value="جاري">جاري</option><option value="مكتمل">مكتمل</option></select>
                </div>
                <div class="form-group"><label>ملف سكتش اب (.skp)</label><input type="file" id="sketchFile" accept=".skp"></div>
                <button class="btn-add" id="saveDesignBtn"><i class="fas fa-save"></i> حفظ التصميم</button>
            </div>
        `;
        document.getElementById('saveDesignBtn').onclick = () => this.handleSaveDesign();
    },

    async handleSaveDesign() {
        const formData = new FormData();
        formData.append('order_id', document.getElementById('designOrderId').value);
        formData.append('start_datetime', document.getElementById('designStart').value);
        formData.append('end_datetime', document.getElementById('designEnd').value);
        formData.append('status', document.getElementById('designStatus').value);
        const file = document.getElementById('sketchFile').files[0];
        if (file) formData.append('sketchup', file);

        try {
            const res = await fetch('/api/designs', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${window.Auth.token}` },
                body: formData
            });
            if (res.ok) this.showToast('تم حفظ بيانات التصميم');
        } catch (err) { this.showToast('خطأ في الاتصال'); }
    },

    // --- Manufacturing Section ---
    async renderManufacturing() {
        this.data.orders = await this.fetchData('orders');
        const mainView = document.getElementById('mainView');
        mainView.innerHTML = `
            <h2 class="section-title"><i class="fas fa-gears"></i> قسم التصنيع</h2>
            <div class="form-row glass" style="padding: 1.5rem;">
                <div class="form-group"><label>الطلب</label>
                    <select id="manOrderId">${this.data.orders.map(o => `<option value="${o.id}">${o.order_number}</option>`).join('')}</select>
                </div>
                <div class="form-group"><label>بداية التصنيع</label><input type="date" id="manStart"></div>
                <div class="form-group"><label>نهاية التصنيع</label><input type="date" id="manEnd"></div>
                <div class="form-group"><label>الحالة</label>
                    <select id="manStatus"><option value="جاري">جاري</option><option value="مكتمل">مكتمل</option></select>
                </div>
                <button class="btn-add" id="saveManBtn"><i class="fas fa-save"></i> حفظ البيانات</button>
            </div>
        `;
        document.getElementById('saveManBtn').onclick = async () => {
            const body = {
                order_id: document.getElementById('manOrderId').value,
                start_datetime: document.getElementById('manStart').value,
                end_datetime: document.getElementById('manEnd').value,
                status: document.getElementById('manStatus').value
            };
            const res = await fetch('/api/manufacturing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${window.Auth.token}` },
                body: JSON.stringify(body)
            });
            if (res.ok) this.showToast('تم الحفظ');
        };
    },

    // --- Installation Section ---
    async renderInstallation() {
        this.data.orders = await this.fetchData('orders');
        const mainView = document.getElementById('mainView');
        mainView.innerHTML = `
            <h2 class="section-title"><i class="fas fa-hard-hat"></i> قسم التركيب</h2>
            <div class="form-row glass" style="padding: 1.5rem;">
                <div class="form-group"><label>الطلب</label>
                    <select id="instOrderId">${this.data.orders.map(o => `<option value="${o.id}">${o.order_number}</option>`).join('')}</select>
                </div>
                <div class="form-group"><label>حالة الموقع</label>
                    <select id="instStatus" onchange="document.getElementById('reasonGroup').style.display = this.value === 'معلق' ? 'block' : 'none'">
                        <option value="قيد العمل">قيد العمل</option>
                        <option value="مكتمل">مكتمل</option>
                        <option value="معلق">معلق</option>
                    </select>
                </div>
                <div class="form-group" id="reasonGroup" style="display:none;"><label>سبب التعليق</label><input type="text" id="instReason"></div>
                <div class="form-group"><label>بداية التركيب</label><input type="date" id="instStart"></div>
                <div class="form-group"><label>نهاية التركيب</label><input type="date" id="instEnd"></div>
                <div class="form-group"><label>صور / فيديو الموقع</label><input type="file" id="instMedia" multiple accept="image/*,video/*"></div>
                <div class="form-group" style="grid-column: span 2;"><label>ملاحظات</label><textarea id="instNotes"></textarea></div>
                <button class="btn-add" id="saveInstBtn"><i class="fas fa-save"></i> حفظ البيانات</button>
            </div>
        `;
        document.getElementById('saveInstBtn').onclick = async () => {
            const formData = new FormData();
            formData.append('order_id', document.getElementById('instOrderId').value);
            formData.append('start_datetime', document.getElementById('instStart').value);
            formData.append('end_datetime', document.getElementById('instEnd').value);
            formData.append('status', document.getElementById('instStatus').value);
            formData.append('pending_reason', document.getElementById('instReason')?.value || '');
            formData.append('notes', document.getElementById('instNotes').value);
            
            const files = document.getElementById('instMedia').files;
            for (let i = 0; i < files.length; i++) {
                formData.append('media', files[i]);
            }

            const res = await fetch('/api/installation', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${window.Auth.token}` },
                body: formData
            });
            if (res.ok) {
                this.showToast('تم حفظ بيانات التركيب والوسائط');
            }
        };
    },

    async deleteInstallationMedia(orderId, filename) {
        if (!confirm('هل أنت متأكد من حذف هذه الصورة/الفيديو؟')) return;
        try {
            const res = await fetch('/api/installation/media', {
                method: 'DELETE',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${window.Auth.token}` 
                },
                body: JSON.stringify({ order_id: orderId, filename })
            });
            if (res.ok) {
                this.showToast('تم حذف الوسائط بنجاح');
                this.viewOrderDetails(orderId); // Refresh details
            } else {
                this.showToast('خطأ في الحذف');
            }
        } catch (err) {
            this.showToast('خطأ في الاتصال');
        }
    },

    // --- User Management (Admin Only) ---
    async renderUsers() {
        const users = await this.fetchData('users');
        const mainView = document.getElementById('mainView');
        mainView.innerHTML = `
            <h2 class="section-title"><i class="fas fa-users-cog"></i> إدارة المستخدمين</h2>
            <div class="form-row glass" style="padding: 1.5rem;">
                <div class="form-group"><label>اسم المستخدم</label><input type="text" id="newUsername"></div>
                <div class="form-group"><label>كلمة المرور</label><input type="text" id="newPassword"></div>
                <div class="form-group"><label>الاسم الكامل</label><input type="text" id="newName"></div>
                <div class="form-group"><label>الصلاحية</label>
                    <select id="newRole"><option value="user">مستخدم عادي</option><option value="admin">مدير</option></select>
                </div>
                <button class="btn-add" id="saveUserBtn"><i class="fas fa-user-plus"></i> إضافة مستخدم</button>
            </div>
            <div class="data-list" id="usersList">
                ${this.renderUserItems(users)}
            </div>
        `;
        document.getElementById('saveUserBtn').onclick = () => this.handleSaveUser();
    },

    renderUserItems(users) {
        if (users.length === 0) return '<p>لا يوجد مستخدمين</p>';
        return users.map(u => `
            <div class="data-item">
                <div class="item-main">
                    <div class="logo-icon-sm" style="background:var(--secondary)"><i class="fas fa-user"></i></div>
                    <div class="item-info">
                        <h4>${u.name} (@${u.username})</h4>
                        <p>كلمة المرور: <span class="password-text" style="color:var(--primary); font-weight:700;">${u.plain_password || '******'}</span> | الصلاحية: ${u.role === 'admin' ? 'مدير' : 'موظف'}</p>
                    </div>
                </div>
                <div class="actions">
                    ${u.username !== 'admin' ? `
                        <button class="btn-action btn-del" onclick="App.deleteUser(${u.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        `).join('');
    },

    async handleSaveUser() {
        const username = document.getElementById('newUsername').value;
        const password = document.getElementById('newPassword').value;
        const name = document.getElementById('newName').value;
        const role = document.getElementById('newRole').value;

        if (!username || !password || !name) return this.showToast('يرجى ملء جميع الحقول');

        try {
            const res = await fetch('/api/users', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${window.Auth.token}` 
                },
                body: JSON.stringify({ username, password, name, role })
            });
            if (res.ok) {
                this.showToast('تم إضافة المستخدم بنجاح');
                this.renderUsers();
            } else {
                const data = await res.json();
                this.showToast(data.error);
            }
        } catch (err) { this.showToast('خطأ في الاتصال'); }
    },

    async deleteUser(id) {
        if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟')) return;
        try {
            const res = await fetch(`/api/users/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${window.Auth.token}` }
            });
            if (res.ok) {
                this.showToast('تم حذف المستخدم');
                this.renderUsers();
            } else {
                this.showToast('خطأ في الحذف');
            }
        } catch (err) { this.showToast('خطأ في الاتصال'); }
    },

    // --- Settings (Admin Only) ---
    async renderSettings() {
        const settings = await this.fetchData('settings');
        const mainView = document.getElementById('mainView');
        mainView.innerHTML = `
            <h2 class="section-title"><i class="fas fa-cog"></i> إعدادات النظام</h2>
            <div class="form-row glass" style="padding: 1.5rem; grid-template-columns: 1fr 1fr;">
                <div class="form-group"><label>اسم التطبيق</label><input type="text" id="setAppName" value="${settings.app_name || ''}"></div>
                <div class="form-group"><label>أيقونة التطبيق (FontAwesome)</label><input type="text" id="setAppLogo" value="${settings.app_logo_type === 'icon' ? settings.app_logo : ''}" placeholder="مثلاً: fas fa-tree"></div>
                <div class="form-group"><label>رفع شعار التطبيق (صورة)</label><input type="file" id="setLogoFile" accept="image/*"></div>
                <div class="form-group" style="grid-column: span 2;"><label>شريط الماركي (المتحرك)</label><textarea id="setMarquee">${settings.marquee_text || ''}</textarea></div>
                <div class="form-group"><label>عنوان شاشة الدخول</label><input type="text" id="setLoginTitle" value="${settings.login_title || ''}"></div>
                <div class="form-group"><label>وصف شاشة الدخول</label><input type="text" id="setLoginSubtitle" value="${settings.login_subtitle || ''}"></div>
                <button class="btn-add" id="saveSettingsBtn" style="grid-column: span 2;"><i class="fas fa-save"></i> حفظ جميع الإعدادات</button>
            </div>
        `;
        document.getElementById('saveSettingsBtn').onclick = () => this.handleSaveSettings();
    },

    async handleSaveSettings() {
        const formData = new FormData();
        formData.append('app_name', document.getElementById('setAppName').value);
        formData.append('app_logo', document.getElementById('setAppLogo').value);
        formData.append('marquee_text', document.getElementById('setMarquee').value);
        formData.append('login_title', document.getElementById('setLoginTitle').value);
        formData.append('login_subtitle', document.getElementById('setLoginSubtitle').value);
        
        const logoFile = document.getElementById('setLogoFile').files[0];
        if (logoFile) {
            formData.append('logo_file', logoFile);
        }

        try {
            const res = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${window.Auth.token}` },
                body: formData
            });
            if (res.ok) {
                this.showToast('تم حفظ الإعدادات بنجاح');
                location.reload(); // Hard reload to apply logo changes properly to all placeholders
            } else {
                this.showToast('خطأ في حفظ الإعدادات');
            }
        } catch (err) { this.showToast('خطأ في الاتصال'); }
    }
};

window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());
