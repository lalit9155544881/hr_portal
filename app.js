

const HealthProApp = {
    // Current user state (simple mock)
    currentUser: null,
    medicinesCart: [],

    // Dynamic Data States
    doctors: [],
    nurses: [],
    medicines: [],

    fetchData: async function() {
        try {
            const docRes = await fetch('/api/doctors');
            if(docRes.ok) {
                const docData = await docRes.json();
                if(docData.success) this.doctors = docData.data;
            }

            const nurseRes = await fetch('/api/nurses');
            if(nurseRes.ok) {
                const nurseData = await nurseRes.json();
                if(nurseData.success) this.nurses = nurseData.data;
            }

            const medRes = await fetch('/api/medicines');
            if(medRes.ok) {
                const medData = await medRes.json();
                if(medData.success) this.medicines = medData.data;
            }
            
            // Re-render based on current page
            const path = window.location.pathname;
            if(path.includes('book-doctor')) this.renderDoctors('all');
            if(path.includes('hire-nurse')) this.renderNurses('all');
            if(path.includes('order-medicines')) this.renderMedicines();

        } catch(err) {
            console.error("Failed to fetch dynamic data", err);
        }
    },

    // Auth functions
    register: async function (name, email, password) {
        try {
            const response = await fetch('/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            const result = await response.json();
            if (result.success) {
                return true;
            } else {
                return result.message; // Return exact error
            }
        } catch (error) {
            console.error("Register Error:", error);
            return "Network Error! Is the backend running?";
        }
    },

    login: async function (email, password) {
        if (!email || !password) return false;
        try {
            const response = await fetch('/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const result = await response.json();
            if (result.success) {
                localStorage.setItem('healthProUser', JSON.stringify({ email: email, name: result.user.name, token: result.user.token }));
                window.location.href = 'dashboard.html';
                return true;
            } else {
                return false;
            }
        } catch (error) {
            console.error("Login Error:", error);
            return false;
        }
    },

    resetPassword: async function (email, newPassword) {
        try {
            const response = await fetch('/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, newPassword })
            });
            const result = await response.json();
            return result; // returns { success: boolean, message: string }
        } catch (error) {
            console.error("Reset Password Error:", error);
            return { success: false, message: "Network Error! Is the backend running?" };
        }
    },

    logout: function () {
        localStorage.removeItem('healthProUser');
        window.location.href = 'index.html';
    },

    checkAuth: function () {
        const user = localStorage.getItem('healthProUser');
        if (!user && !window.location.pathname.endsWith('index.html') && window.location.pathname !== '/') {
            window.location.href = 'index.html';
        } else if (user) {
            this.currentUser = JSON.parse(user);
            const userNameElements = document.querySelectorAll('.user-name-display');
            userNameElements.forEach(el => {
                el.textContent = this.currentUser.name;
            });
        }
    },

    // UI Helper logic
    currentBookingDoctor: null,

    startBookingFlow: function (doctorName) {
        this.currentBookingDoctor = doctorName;
        const modalEl = document.getElementById('bookingDetailsModal');
        if (modalEl) {
            document.getElementById('bookingDetailsForm').reset();
            const detailsModal = new bootstrap.Modal(modalEl);
            detailsModal.show();
        } else {
            alert(`Appointment booked with ${doctorName}!`);
        }
    },

    showBookingSummary: function () {
        const detailsModalEl = document.getElementById('bookingDetailsModal');
        const detailsModalInstance = bootstrap.Modal.getInstance(detailsModalEl);
        if (detailsModalInstance) detailsModalInstance.hide();

        const name = document.getElementById('patientName').value || 'N/A';
        const address = document.getElementById('patientAddress').value || 'N/A';
        const state = document.getElementById('patientState').value || 'N/A';
        const district = document.getElementById('patientDistrict').value || 'N/A';
        const reason = document.getElementById('patientReason').value || 'N/A';

        setTimeout(() => {
            document.getElementById('summaryDoctorName').innerText = this.currentBookingDoctor;
            document.getElementById('summaryPatientName').innerText = name;
            document.getElementById('summaryAddress').innerText = address;
            document.getElementById('summaryDistrict').innerText = district;
            document.getElementById('summaryState').innerText = state;
            document.getElementById('summaryReason').innerText = reason;

            const summaryModalEl = document.getElementById('bookingSummaryModal');
            if (summaryModalEl) {
                const summaryModal = new bootstrap.Modal(summaryModalEl);
                summaryModal.show();
            }
        }, 400);
    },

    proceedToPayment: function () {
        const summaryModalEl = document.getElementById('bookingSummaryModal');
        const summaryModalInstance = bootstrap.Modal.getInstance(summaryModalEl);
        if (summaryModalInstance) summaryModalInstance.hide();

        setTimeout(() => {
            const paymentModalEl = document.getElementById('paymentModal');
            if (paymentModalEl) {
                document.getElementById('paymentDoctorName').innerText = this.currentBookingDoctor;
                const paymentModal = new bootstrap.Modal(paymentModalEl);
                paymentModal.show();
            }
        }, 400);
    },

    processPayment: function (method) {
        const modalEl = document.getElementById('paymentModal');
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) modalInstance.hide();

        let patientName = "Patient";
        let reason = "Consultation";
        const nameInput = document.getElementById('patientName');
        const reasonInput = document.getElementById('patientReason');
        if (nameInput && nameInput.value) patientName = nameInput.value;
        if (reasonInput && reasonInput.value) reason = reasonInput.value;

        setTimeout(() => {
            if (method === 'Online') {
                // Call our local backend to generate an order
                fetch('/create-order', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ amount: 500 }) // 500 INR
                })
                    .then(response => response.json())
                    .then(order => {
                        var options = {
                            "key": "rzp_test_SZkIp6yfmLPc3o", // User specific test key
                            "amount": order.amount,
                            "currency": order.currency,
                            "name": "HealthPro",
                            "description": "Doctor Booking Payment",
                            "order_id": order.id,
                            "handler": function (response) {
                                alert(`Razorpay Payment Successful! Payment ID: ${response.razorpay_payment_id}\n\nAppointment confirmed with ${HealthProApp.currentBookingDoctor} for ${patientName}!\nReason: ${reason}`);
                                HealthProApp.saveBooking('Doctor Appointment', `${HealthProApp.currentBookingDoctor} (Online - ${response.razorpay_payment_id}) for ${patientName}`).then(() => {
                                    window.location.href = 'booking-history.html';
                                });
                                HealthProApp.currentBookingDoctor = null;
                                document.getElementById('bookingDetailsForm').reset();
                            },
                            "prefill": {
                                "name": patientName,
                                "email": "test@example.com",
                                "contact": "9999999999"
                            },
                            "theme": {
                                "color": "#0b5ed7"
                            }
                        };
                        var rzp1 = new Razorpay(options);
                        rzp1.on('payment.failed', function (response) {
                            alert(`Payment Failed: ${response.error.description}`);
                        });
                        rzp1.open();
                    })
                    .catch(err => {
                        console.error("Payment initiation failed", err);
                        alert("Failed to initialize payment gateway. Is the backend running?");
                    });

            } else {
                alert(`Appointment confirmed with ${this.currentBookingDoctor}!\nPatient: ${patientName}\nReason: ${reason}\nPayment Method: ${method} at Clinic`);
                this.saveBooking('Doctor Appointment', `${this.currentBookingDoctor} (${method}) for ${patientName}`).then(() => {
                    window.location.href = 'booking-history.html';
                });
                this.currentBookingDoctor = null;
                document.getElementById('bookingDetailsForm').reset();
            }
        }, 400); // Wait for modal to hide
    },

    saveBooking: async function (type, details) {
        if (!this.currentUser) return;
        try {
            await fetch('/bookings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: this.currentUser.email, type, details, date: new Date().toLocaleDateString() })
            });
        } catch (err) {
            console.error("Booking save err:", err);
        }
    },

    renderBookingHistory: async function () {
        const container = document.getElementById('bookings-container');
        if (!container) return;

        if (!this.currentUser) return;

        container.innerHTML = '<div class="col-12 text-center py-5 text-muted"><i class="fas fa-spinner fa-spin fa-2x"></i><p class="mt-2">Loading History from MongoDB Atlas...</p></div>';

        try {
            const response = await fetch(`/bookings/${encodeURIComponent(this.currentUser.email)}`);
            const result = await response.json();

            container.innerHTML = '';
            const bookings = result.bookings || [];
            if (bookings.length === 0) {
                container.innerHTML = '<div class="col-12 text-center py-5 text-muted">You have no booking history yet.</div>';
                return;
            }

            bookings.forEach(b => {
                let icon = b.type.includes('Doctor') ? 'fa-user-md text-primary' : (b.type.includes('Pharmacy') ? 'fa-pills text-danger': 'fa-user-nurse text-success');
                
                let ratingHtml = "";
                if (b.rating > 0) {
                    let stars = [];
                    for(let i=1; i<=5; i++) {
                        stars.push(`<i class="fas fa-star ${i <= b.rating ? 'text-warning' : 'text-muted'}"></i>`);
                    }
                    ratingHtml = `
                        <div class="mt-2">
                            ${stars.join('')} <span class="ms-1 small fw-bold">${b.rating}/5</span>
                            ${b.feedback ? `<p class="small text-muted fst-italic mb-0 mt-1">"${b.feedback}"</p>` : ''}
                        </div>
                    `;
                } else {
                    ratingHtml = `
                        <br><button class="btn btn-sm btn-outline-warning mt-2 rounded-pill shadow-sm" onclick="HealthProApp.openRatingModal('${b._id}')">
                            <i class="far fa-star me-1"></i>Rate Experience
                        </button>
                    `;
                }

                container.innerHTML += `
                <div class="col-md-6 mb-3 fade-in">
                    <div class="card glass-card h-100">
                        <div class="card-body d-flex align-items-start">
                            <div class="bg-light rounded-circle p-3 me-3 shadow-sm">
                                <i class="fas ${icon} fa-fw fa-2x"></i>
                            </div>
                            <div class="flex-grow-1">
                                <h5 class="mb-1 fw-bold text-dark">${b.type}</h5>
                                <p class="mb-1 text-muted small">${b.details}</p>
                                <small class="text-secondary fw-semibold">Booked on: ${b.date}</small>
                                ${ratingHtml}
                            </div>
                        </div>
                    </div>
                </div>
            `;
            });
        } catch (err) {
            console.error("Booking fetch err:", err);
            container.innerHTML = '<div class="col-12 text-center py-5 text-danger"><i class="fas fa-exclamation-triangle fa-2x mb-2"></i><br>Failed to load bookings from Cloud Atlas.</div>';
        }
    },

    currentRatingBookingId: null,
    currentRatingStars: 5,

    openRatingModal: function(bookingId) {
        this.currentRatingBookingId = bookingId;
        this.selectStar(5); // Default 5 stars
        const feedbackInput = document.getElementById('ratingFeedback');
        if(feedbackInput) feedbackInput.value = '';
        const modalEl = document.getElementById('ratingModal');
        if(modalEl) {
            const modal = new bootstrap.Modal(modalEl);
            modal.show();
        }
    },

    selectStar: function(rating) {
        this.currentRatingStars = rating;
        const starsContainer = document.getElementById('starSelection');
        if(!starsContainer) return;

        const stars = starsContainer.querySelectorAll('i');
        stars.forEach((star, index) => {
            if(index < rating) {
                star.classList.remove('far');
                star.classList.add('fas');
            } else {
                star.classList.remove('fas');
                star.classList.add('far');
            }
        });
    },

    submitRating: async function() {
        if(!this.currentRatingBookingId) return;

        const feedbackInput = document.getElementById('ratingFeedback');
        const feedback = feedbackInput ? feedbackInput.value.trim() : '';
        const rating = this.currentRatingStars;
        
        try {
            const res = await fetch(`/api/bookings/${this.currentRatingBookingId}/rate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rating, feedback })
            });
            const data = await res.json();
            if(data.success) {
                const modalEl = document.getElementById('ratingModal');
                const modalInstance = bootstrap.Modal.getInstance(modalEl);
                if(modalInstance) modalInstance.hide();
                
                // Set brief success timeout before re-render
                setTimeout(() => {
                    this.renderBookingHistory();
                }, 300);
            } else {
                alert("Failed to save rating!");
            }
        } catch(e) {
            console.error(e);
            alert("Network error.");
        }
    },

    currentBookingNurse: null,
    currentNurseRate: 0,
    currentNurseTotalCost: 0,

    startNurseBooking: function(nurseName, rateString) {
        this.currentBookingNurse = nurseName;
        // Parse "$35/hr" to 35
        this.currentNurseRate = parseInt(rateString.replace(/[^0-9]/g, ''));
        const modalEl = document.getElementById('nurseBookingDetailsModal');
        if(modalEl) {
            document.getElementById('nurseBookingDetailsForm').reset();
            const detailsModal = new bootstrap.Modal(modalEl);
            detailsModal.show();
        }
    },

    showNurseBookingSummary: function() {
        const detailsModalEl = document.getElementById('nurseBookingDetailsModal');
        const detailsModalInstance = bootstrap.Modal.getInstance(detailsModalEl);
        if(detailsModalInstance) detailsModalInstance.hide();
        
        const name = document.getElementById('nursePatientName').value || 'N/A';
        const address = document.getElementById('nursePatientAddress').value || 'N/A';
        const reason = document.getElementById('nursePatientReason').value || 'N/A';
        const hours = parseInt(document.getElementById('nurseHours').value) || 1;
        this.currentNurseTotalCost = hours * this.currentNurseRate;
        
        setTimeout(() => {
            document.getElementById('summaryNurseName').innerText = this.currentBookingNurse;
            document.getElementById('summaryNursePatientName').innerText = name;
            document.getElementById('summaryNurseAddress').innerText = address;
            document.getElementById('summaryNurseReason').innerText = reason;
            document.getElementById('summaryNurseHours').innerText = hours + ' hours';
            document.getElementById('summaryNurseTotal').innerText = '₹' + this.currentNurseTotalCost;
            
            const summaryModalEl = document.getElementById('nurseBookingSummaryModal');
            if(summaryModalEl) {
                const summaryModal = new bootstrap.Modal(summaryModalEl);
                summaryModal.show();
            }
        }, 400);
    },

    proceedToNursePayment: function() {
        const summaryModalEl = document.getElementById('nurseBookingSummaryModal');
        const summaryModalInstance = bootstrap.Modal.getInstance(summaryModalEl);
        if(summaryModalInstance) summaryModalInstance.hide();
        
        setTimeout(() => {
            const paymentModalEl = document.getElementById('nursePaymentModal');
            if(paymentModalEl) {
                document.getElementById('paymentNurseName').innerText = this.currentBookingNurse;
                const paymentModal = new bootstrap.Modal(paymentModalEl);
                paymentModal.show();
            }
        }, 400);
    },

    processNursePayment: function(method) {
        const modalEl = document.getElementById('nursePaymentModal');
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if(modalInstance) modalInstance.hide();
        
        let patientName = document.getElementById('nursePatientName').value || "Patient";
        let hours = document.getElementById('nurseHours').value || "1";

        setTimeout(() => {
            if (method === 'Online') {
                const inrAmount = this.currentNurseTotalCost; // rate is already in INR
                fetch('/create-order', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ amount: inrAmount }) 
                })
                .then(response => response.json())
                .then(order => {
                    var options = {
                        "key": "rzp_test_SZkIp6yfmLPc3o", 
                        "amount": order.amount,
                        "currency": order.currency,
                        "name": "HealthPro",
                        "description": "Nurse Booking Payment",
                        "order_id": order.id, 
                        "handler": function (response) {
                            alert(`Razorpay Payment Successful! Payment ID: ${response.razorpay_payment_id}\n\nNurse ${HealthProApp.currentBookingNurse} booked for ${hours} hours.\nTotal paid: ₹${HealthProApp.currentNurseTotalCost}`);
                            HealthProApp.saveBooking('Nurse Hired', `${HealthProApp.currentBookingNurse} (${hours} hrs, Online) for ${patientName}`).then(() => {
                                window.location.href = 'booking-history.html';
                            });
                            HealthProApp.currentBookingNurse = null;
                        },
                        "prefill": { "name": patientName, "email": "test@example.com", "contact": "9999999999" },
                        "theme": { "color": "#0b5ed7" }
                    };
                    var rzp1 = new Razorpay(options);
                    rzp1.on('payment.failed', function (response){
                        alert(`Payment Failed: ${response.error.description}`);
                    });
                    rzp1.open();
                })
                .catch(err => {
                    console.error("Payment initiation failed", err);
                    alert("Failed to initialize payment gateway.");
                });
            } else {
                alert(`Nurse confirmed: ${this.currentBookingNurse}!\nPatient: ${patientName}\nHours: ${hours}\nTotal Cost: ₹${this.currentNurseTotalCost} to be paid on Arrival`);
                this.saveBooking('Nurse Hired', `${this.currentBookingNurse} (${hours} hrs, Cash) for ${patientName}`).then(() => {
                    window.location.href = 'booking-history.html';
                });
                this.currentBookingNurse = null;
            }
        }, 400); 
    },

    renderDoctors: function (filterSpecialty = 'all') {
        const container = document.getElementById('doctors-container');
        if (!container) return;

        container.innerHTML = '';
        const filtered = filterSpecialty === 'all'
            ? this.doctors
            : this.doctors.filter(d => d.specialty === filterSpecialty);

        if (filtered.length === 0) {
            container.innerHTML = '<div class="col-12 text-center text-muted py-5">No doctors found for this specialty.</div>';
            return;
        }

        filtered.forEach(doc => {
            const isAvail = doc.available === undefined ? true : doc.available;
            const exp = doc.experience || "10+ years";

            container.innerHTML += `
                <div class="col-md-6 col-lg-4 mb-4 fade-in">
                    <div class="card glass-card h-100 overflow-hidden">
                        <img src="${doc.image}" class="card-img-top service-item-img" alt="${doc.name}">
                        <div class="card-body d-flex flex-column">
                            <h5 class="card-title text-primary">${doc.name}</h5>
                            <p class="card-text text-muted mb-1"><i class="fas fa-stethoscope me-2"></i><span class="text-capitalize">${doc.specialty}</span></p>
                            <p class="card-text text-muted mb-1"><i class="fas fa-award me-2"></i>Exp: ${exp}</p>
                            <p class="card-text text-muted mb-3"><i class="fas fa-map-marker-alt me-2 text-danger"></i>${doc.distance}</p>
                            
                            <div class="mt-auto d-flex justify-content-between align-items-center">
                                <span class="badge ${isAvail ? 'badge-custom' : 'bg-secondary'}">${isAvail ? 'Available' : 'Busy'}</span>
                                <button class="btn btn-primary-custom btn-sm" onclick="HealthProApp.startBookingFlow('${doc.name}')" ${isAvail ? '' : 'disabled'}>Book Now</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
    },

    renderNurses: function (filterLocation = 'all') {
        const container = document.getElementById('nurses-container');
        if (!container) return;

        container.innerHTML = '';
        const filtered = filterLocation === 'all'
            ? this.nurses
            : this.nurses.filter(n => n.location === filterLocation);

        if (filtered.length === 0) {
            container.innerHTML = '<div class="col-12 text-center text-muted py-5">No nurses found in this location.</div>';
            return;
        }

        filtered.forEach(nurse => {
            container.innerHTML += `
                <div class="col-md-6 mb-4 fade-in">
                    <div class="card glass-card h-100 d-flex flex-row overflow-hidden">
                        <img src="${nurse.image}" class="w-25 object-fit-cover" alt="${nurse.name}">
                        <div class="card-body">
                            <h5 class="card-title text-primary">${nurse.name}</h5>
                            <p class="card-text text-muted mb-1"><i class="fas fa-user-md me-2"></i>${nurse.type}</p>
                            <p class="card-text text-muted mb-1"><i class="fas fa-map-marker-alt me-2 text-danger"></i>${nurse.distance} <span class="text-secondary fw-semibold"> • <span class="text-capitalize">${nurse.location}</span></span></p>
                            <p class="card-text fw-bold text-success mb-3">${nurse.hourlyRate}</p>
                            <button class="btn btn-secondary-custom btn-sm" onclick="HealthProApp.startNurseBooking('${nurse.name}', '${nurse.hourlyRate}')">Hire Nurse</button>
                        </div>
                    </div>
                </div>
            `;
        });
    },

    renderMedicines: function () {
        const container = document.getElementById('medicines-container');
        if (!container) return;

        container.innerHTML = '';
        this.medicines.forEach(med => {
            container.innerHTML += `
                <div class="col-md-4 col-sm-6 mb-4 fade-in">
                    <div class="card glass-card h-100 overflow-hidden text-center p-3">
                        <img src="${med.image}" class="img-fluid rounded mb-3" style="height: 150px; object-fit: cover;" alt="${med.name}">
                        <h5 class="card-title">${med.name}</h5>
                        <p class="card-text small text-muted">${med.category}</p>
                        <h6 class="fw-bold mb-3">${med.price}</h6>
                        <button class="btn btn-primary-custom w-100" onclick="HealthProApp.addToCart(${med.id})"><i class="fas fa-shopping-cart me-2"></i>Add to Cart</button>
                    </div>
                </div>
            `;
        });
    },

    addToCart: function (id) {
        const med = this.medicines.find(m => m.id === id);
        if (med) {
            this.medicinesCart.push(med);
            this.updateCartBadge();
            
            // Optional mini toast/alert without blocking
            const btn = document.activeElement;
            if(btn && btn.classList.contains('btn-primary-custom')) {
                const originalText = btn.innerHTML;
                btn.innerHTML = '<i class="fas fa-check"></i> Added!';
                btn.classList.add('btn-success');
                setTimeout(() => {
                    btn.innerHTML = originalText;
                    btn.classList.remove('btn-success');
                }, 1000);
            }
        }
    },

    removeFromCart: function (index) {
        this.medicinesCart.splice(index, 1);
        this.updateCartBadge();
        this.renderCartModal(true); // RE-render to show updated list
    },

    updateCartBadge: function () {
        const badge = document.getElementById('cartBadgeCount');
        if (badge) {
            badge.innerText = this.medicinesCart.length;
        }
    },

    renderCartModal: function (keepOpen = false) {
        const listContainer = document.getElementById('cartItemsList');
        const emptyState = document.getElementById('cartEmptyState');
        const footerState = document.getElementById('cartFooterSection');
        
        if(!listContainer) return;

        if (this.medicinesCart.length === 0) {
            listContainer.innerHTML = '';
            emptyState.classList.remove('d-none');
            footerState.classList.add('d-none');
        } else {
            emptyState.classList.add('d-none');
            footerState.classList.remove('d-none');
            
            let html = '';
            let totalCost = 0;
            this.medicinesCart.forEach((item, index) => {
                // parse price "$5.99" -> 5.99
                const priceNum = parseFloat(item.price.replace(/[^0-9.]/g, ''));
                totalCost += priceNum;
                html += `
                    <div class="d-flex justify-content-between align-items-center mb-3 p-2 border-bottom">
                        <div class="d-flex align-items-center">
                            <img src="${item.image}" class="rounded me-3" style="width: 50px; height: 50px; object-fit: cover;">
                            <div>
                                <h6 class="mb-0 fw-semibold">${item.name}</h6>
                                <small class="text-success fw-bold">${item.price}</small>
                            </div>
                        </div>
                        <button class="btn btn-sm btn-outline-danger shadow-sm" onclick="HealthProApp.removeFromCart(${index})"><i class="fas fa-trash"></i></button>
                    </div>
                `;
            });
            listContainer.innerHTML = html;
            document.getElementById('cartTotalDisplay').innerText = '₹' + totalCost.toFixed(2);
        }

        if(!keepOpen) {
            const cartModalEl = document.getElementById('pharmacyCartModal');
            if(cartModalEl) {
                const cartModal = new bootstrap.Modal(cartModalEl);
                cartModal.show();
            }
        }
    },

    processCartPayment: function(method) {
        if(this.medicinesCart.length === 0) return;
        
        let totalCost = 0;
        let itemNames = [];
        this.medicinesCart.forEach(item => {
            totalCost += parseFloat(item.price.replace(/[^0-9.]/g, ''));
            itemNames.push(item.name);
        });
        
        // Capture address
        const nameInput = document.getElementById('deliveryName');
        const phoneInput = document.getElementById('deliveryPhone');
        const pincodeInput = document.getElementById('deliveryPincode');
        const addressInput = document.getElementById('deliveryAddress');
        
        let name = nameInput ? nameInput.value.trim() : "";
        let phone = phoneInput ? phoneInput.value.trim() : "";
        let pincode = pincodeInput ? pincodeInput.value.trim() : "";
        let address = addressInput ? addressInput.value.trim() : "";

        if (!name || !phone || !pincode || !address) {
            alert("Please fill in all delivery details (Name, Mobile, Pincode, Address)!");
            return; // STOP execution
        }

        const fullDeliveryText = `${name} | Ph: ${phone} | Pin: ${pincode} | Addr: ${address}`;
        const detailsStr = itemNames.join(', ') + ` (Total: ₹${totalCost.toFixed(2)}) \nDeliver to: ${fullDeliveryText}`;
        
        const modalEl = document.getElementById('pharmacyCartModal');
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if(modalInstance) modalInstance.hide();
        
        // reset fields
        if(nameInput) nameInput.value = "";
        if(phoneInput) phoneInput.value = "";
        if(pincodeInput) pincodeInput.value = "";
        if(addressInput) addressInput.value = "";

        setTimeout(() => {
            if (method === 'Online') {
                const inrAmount = parseInt(totalCost); 
                fetch('/create-order', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ amount: inrAmount }) 
                })
                .then(response => response.json())
                .then(order => {
                    var options = {
                        "key": "rzp_test_SZkIp6yfmLPc3o", 
                        "amount": order.amount,
                        "currency": order.currency,
                        "name": "HealthPro Pharmacy",
                        "description": "Medicine Purchase",
                        "order_id": order.id, 
                        "handler": function (response) {
                            alert(`Razorpay Payment Successful! Payment ID: ${response.razorpay_payment_id}\n\nMedicines ordered successfully.\nTotal paid: ₹${totalCost.toFixed(2)}`);
                            HealthProApp.saveBooking('Pharmacy Order', `${detailsStr} [Paid via Razorpay]`).then(() => {
                                window.location.href = 'booking-history.html';
                            });
                            HealthProApp.medicinesCart = []; // clear cart
                        },
                        "prefill": { "name": "Patient", "email": "test@example.com", "contact": "9999999999" },
                        "theme": { "color": "#e65c00" }
                    };
                    var rzp1 = new Razorpay(options);
                    rzp1.on('payment.failed', function (response){
                        alert(`Payment Failed: ${response.error.description}`);
                    });
                    rzp1.open();
                })
                .catch(err => {
                    console.error("Payment initiation failed", err);
                    alert("Failed to initialize payment gateway.");
                });
            } else {
                alert(`Medicines ordered successfully!\nItems: ${itemNames.length}\nTotal Cost: ₹${totalCost.toFixed(2)} to be paid on Delivery (COD)`);
                this.saveBooking('Pharmacy Order', `${detailsStr} [Cash on Delivery]`).then(() => {
                    window.location.href = 'booking-history.html';
                });
                this.medicinesCart = [];
            }
        }, 400); 
    },

    renderFooter: function () {
        const path = window.location.pathname;
        if (path.endsWith('index.html') || path === '/' || path.endsWith('/')) {
            return; // Skip on login page
        }

        const footerHTML = `
        <footer class="bg-dark text-white pt-5 pb-4 mt-5">
            <div class="container text-center text-md-start mt-3">
                <div class="row text-center text-md-start">
                    <div class="col-md-3 col-lg-3 col-xl-3 mx-auto mt-3">
                        <h5 class="text-uppercase mb-4 fw-bold text-primary"><i class="fas fa-heartbeat me-2"></i>HealthPro</h5>
                        <p>Your premium healthcare destination. Book top specialist doctors, hire professional home care nurses, and order prescribed medicines—all in one place.</p>
                    </div>

                    <div class="col-md-2 col-lg-2 col-xl-2 mx-auto mt-3">
                        <h5 class="text-uppercase mb-4 fw-bold text-primary">Services</h5>
                        <p><a href="book-doctor.html" class="text-white text-decoration-none">Book Doctor</a></p>
                        <p><a href="hire-nurse.html" class="text-white text-decoration-none">Hire Nurse</a></p>
                        <p><a href="order-medicines.html" class="text-white text-decoration-none">Order Medicines</a></p>
                    </div>

                    <div class="col-md-3 col-lg-2 col-xl-2 mx-auto mt-3">
                        <h5 class="text-uppercase mb-4 fw-bold text-primary">Useful Links</h5>
                        <p><a href="dashboard.html" class="text-white text-decoration-none">Dashboard</a></p>
                        <p><a href="booking-history.html" class="text-white text-decoration-none">Booking History</a></p>
                    </div>

                    <div class="col-md-4 col-lg-3 col-xl-3 mx-auto mt-3">
                        <h5 class="text-uppercase mb-4 fw-bold text-primary">Contact</h5>
                        <p><i class="fas fa-map-marker-alt me-3"></i> 101 Wellness Way, Mumbai, IN</p>
                        <p><i class="fas fa-envelope me-3"></i> support@healthpro.in</p>
                        <p><i class="fas fa-phone me-3"></i> +91 80000 00000</p>
                    </div>
                </div>

                <hr class="mb-4">

                <div class="row align-items-center">
                    <div class="col-md-6 col-lg-8">
                        <p class="text-center text-md-start mb-0">© 2026 Copyright:
                            <a href="#" class="text-decoration-none"><strong class="text-primary">HealthPro Inc.</strong></a>
                        </p>
                    </div>
                    <div class="col-md-6 col-lg-4 text-center text-md-end mt-3 mt-md-0">
                        <a href="#" class="btn btn-outline-light btn-floating m-1 btn-sm rounded-circle"><i class="fab fa-facebook-f"></i></a>
                        <a href="#" class="btn btn-outline-light btn-floating m-1 btn-sm rounded-circle"><i class="fab fa-twitter"></i></a>
                        <a href="#" class="btn btn-outline-light btn-floating m-1 btn-sm rounded-circle"><i class="fab fa-instagram"></i></a>
                        <a href="#" class="btn btn-outline-light btn-floating m-1 btn-sm rounded-circle"><i class="fab fa-linkedin-in"></i></a>
                    </div>
                </div>
            </div>
        </footer>
        `;
        document.body.insertAdjacentHTML('beforeend', footerHTML);
    },

    // --- SOS Ambulance Tracking Logic ---
    map: null,
    userMarker: null,
    ambulanceMarker: null,
    userLocation: null,
    ambulanceLocation: null,
    simulationInterval: null,

    initSosMap: function() {
        // Fallback Delhi Coordinates
        let startLat = 28.6139;
        let startLng = 77.2090;

        // Init Map
        this.map = L.map('ambulanceMap', { zoomControl: false }).setView([startLat, startLng], 12);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(this.map);

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.userLocation = [position.coords.latitude, position.coords.longitude];
                    this.map.setView(this.userLocation, 15);

                    // Add Blue Dot for User
                    const userIcon = L.divIcon({
                        className: 'custom-div-icon',
                        html: "<div style='background-color:#0b5ed7; width:20px; height:20px; border-radius:50%; border:3px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.5);'></div>",
                        iconSize: [20, 20],
                        iconAnchor: [10, 10]
                    });
                    this.userMarker = L.marker(this.userLocation, {icon: userIcon}).addTo(this.map)
                        .bindPopup("<b>You are here</b><br>Need urgent help.").openPopup();

                    // Update Status UI
                    document.getElementById('sosLoader').classList.add('d-none');
                    document.getElementById('sosStatusText').innerHTML = "GPS Locked! <span class='text-success'><i class='fas fa-check-circle'></i></span>";
                    document.getElementById('sosEtaText').innerText = "Ready to dispatch nearest unit.";
                    document.getElementById('dispatchControls').classList.remove('d-none');
                },
                (error) => {
                    console.warn("Geolocation denied/failed. Using default coordinates.", error);
                    this.userLocation = [startLat, startLng];
                    document.getElementById('sosLoader').classList.add('d-none');
                    document.getElementById('sosStatusText').innerText = "Location Denied";
                    document.getElementById('sosEtaText').innerText = "Using default safe-zone (New Delhi)";
                    document.getElementById('dispatchControls').classList.remove('d-none');
                },
                { enableHighAccuracy: true, timeout: 5000 }
            );
        } else {
            alert("Geolocation is not supported by this browser.");
        }
    },

    triggerAmbulance: function() {
        if (!this.userLocation) return;
        
        // Hide dispatch button
        document.getElementById('dispatchControls').classList.add('d-none');
        document.getElementById('sosLoader').classList.remove('d-none');
        document.getElementById('sosLoader').classList.remove('text-danger');
        document.getElementById('sosLoader').classList.add('text-primary');
        document.getElementById('sosStatusText').innerText = "Ambulance Dispatched!";
        document.getElementById('sosEtaText').innerText = "ETA: Calculating...";

        // Spawn Ambulance approx 1km away
        const offsetLat = this.userLocation[0] + (Math.random() > 0.5 ? 0.01 : -0.01);
        const offsetLng = this.userLocation[1] + (Math.random() > 0.5 ? 0.01 : -0.01);
        this.ambulanceLocation = [offsetLat, offsetLng];

        const ambIcon = L.divIcon({
            className: 'custom-div-icon',
            html: "<div style='font-size:24px; color:red; text-shadow: 0 0 5px white;' class='heartbeat-animation'><i class='fas fa-ambulance'></i></div>",
            iconSize: [30, 30],
            iconAnchor: [15, 15]
        });

        this.ambulanceMarker = L.marker(this.ambulanceLocation, {icon: ambIcon}).addTo(this.map)
            .bindPopup("<b>Unit 404</b><br>En Route");

        // Fit bounds to see both
        const group = new L.featureGroup([this.userMarker, this.ambulanceMarker]);
        this.map.fitBounds(group.getBounds(), {padding: [50, 50]});

        // Setup 15-second simulation (15 ticks of 1 sec)
        let totalTicks = 15;
        let currentTick = 0;
        
        let pathLat = (this.userLocation[0] - this.ambulanceLocation[0]) / totalTicks;
        let pathLng = (this.userLocation[1] - this.ambulanceLocation[1]) / totalTicks;

        this.simulationInterval = setInterval(() => {
            currentTick++;
            let timeLeft = totalTicks - currentTick;
            
            // Update Position
            let newLat = this.ambulanceLocation[0] + (pathLat * currentTick);
            let newLng = this.ambulanceLocation[1] + (pathLng * currentTick);
            this.ambulanceMarker.setLatLng([newLat, newLng]);

            // Update UI ETA
            document.getElementById('sosEtaText').innerText = `ETA: ${timeLeft} seconds away`;

            if (currentTick >= totalTicks) {
                clearInterval(this.simulationInterval);
                this.ambulanceArrived();
            }
        }, 1000);
    },

    ambulanceArrived: function() {
        document.getElementById('sosLoader').classList.add('d-none');
        document.getElementById('sosStatusText').innerHTML = "Arrived at Location!";
        document.getElementById('sosStatusText').className = "fw-bold text-success mb-1";
        document.getElementById('sosEtaText').innerText = "Please board the ambulance.";

        // Save SOS to Backend
        let userEmail = (this.currentUser && this.currentUser.email) ? this.currentUser.email : "guest_sos@healthpro.com";
        fetch('/bookings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                email: userEmail, 
                type: 'Emergency SOS Ambulance', 
                details: `Dispatched & Arrived at GPS [${this.userLocation[0].toFixed(4)}, ${this.userLocation[1].toFixed(4)}]`,
                date: new Date().toLocaleDateString()
            })
        }).catch(e => console.error("Could not log SOS to database.", e));

        // Show Success Modal
        const modalEl = document.getElementById('ambulanceArrivedModal');
        if(modalEl) {
            const modal = new bootstrap.Modal(modalEl);
            modal.show();
        }
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    HealthProApp.checkAuth();
    HealthProApp.renderFooter();
    HealthProApp.fetchData();
});
