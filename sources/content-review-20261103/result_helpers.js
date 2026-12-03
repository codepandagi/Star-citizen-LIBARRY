(function (root, factory) {
    const exported = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = exported;
    }
    if (root) {
        root.WbResultHelpers = exported;
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    function normalizeCents(value) {
        const num = Number(value || 0);
        if (!Number.isFinite(num)) return 0;
        return Math.max(0, Math.round(num));
    }

    function computeDisplayedRouteMetrics(result, fromShipMsrpCents, includeSeedShipPrice) {
        const includeSeed = includeSeedShipPrice !== false;
        const seedShipPriceCents = normalizeCents(fromShipMsrpCents);
        const directCostCentsRaw = normalizeCents(result?.direct_cost);
        const totalCostCentsRaw = normalizeCents(result?.total_cost);
        const totalSavingsCents = normalizeCents(result?.total_savings);

        const directCostCents = includeSeed
            ? directCostCentsRaw
            : Math.max(0, directCostCentsRaw - seedShipPriceCents);
        const totalCostCents = includeSeed
            ? totalCostCentsRaw
            : Math.max(0, totalCostCentsRaw - seedShipPriceCents);
        const discountRateText = directCostCents > 0
            ? (Math.round(((totalSavingsCents / directCostCents) * 1000)) / 10).toFixed(1)
            : "0.0";

        return {
            directCostCents,
            totalCostCents,
            totalSavingsCents,
            discountRateText,
            initialAccumulatedPaidCents: includeSeed ? seedShipPriceCents : 0,
        };
    }

    function canQuickExcludeStepTarget(step, stepIndex, steps) {
        if (!step || !Array.isArray(steps) || steps.length === 0) {
            return false;
        }
        return stepIndex >= 0 && stepIndex < (steps.length - 1);
    }

    function addTransientExcludedShip(existingIds, shipId) {
        const nextIds = Array.isArray(existingIds) ? existingIds.slice() : [];
        const normalizedId = Number(shipId);
        if (!Number.isInteger(normalizedId) || nextIds.includes(normalizedId)) {
            return nextIds;
        }
        nextIds.push(normalizedId);
        return nextIds;
    }

    function isHangarBridgeSupportedOrigin(originLike) {
        if (!originLike || typeof originLike !== "string") {
            return false;
        }

        try {
            const parsedUrl = new URL(originLike);
            const normalizedHost = String(parsedUrl.hostname || "").trim().toLowerCase();
            const normalizedProtocol = String(parsedUrl.protocol || "").trim().toLowerCase();

            if (!["http:", "https:"].includes(normalizedProtocol)) {
                return false;
            }

            return (
                normalizedHost === "localhost" ||
                normalizedHost === "127.0.0.1" ||
                normalizedHost === "sc-wb.wanleshe.com"
            );
        } catch (error) {
            return false;
        }
    }

    function classifyHangarConnectResponse(response, options) {
        const extensionSeenBefore = options?.extensionSeenBefore === true;
        const normalizedCode = Number(response?.code);

        if (Number.isFinite(normalizedCode) && normalizedCode === 200) {
            return {
                state: "connected",
                shouldOpenInstallModal: false,
                messageKey: null,
            };
        }

        if (!response || response.error === "timeout") {
            return {
                state: "unreachable",
                shouldOpenInstallModal: !extensionSeenBefore,
                messageKey: extensionSeenBefore
                    ? "hangar.sync.extensionUnavailableError"
                    : "hangar.sync.extensionUnavailableStatus",
            };
        }

        return {
            state: "error",
            shouldOpenInstallModal: false,
            messageKey: "hangar.sync.pluginError",
        };
    }

    function classifyHangarIdentifyResponse(response) {
        const normalizedCode = Number(response?.code);
        const payloadHandle = String(response?.payload?.handle || "").trim();
        const errorText = String(
            response?.error ||
            response?.payload?.error ||
            "",
        ).toLowerCase();

        if (!response || response.error === "timeout") {
            return {
                state: "error",
                messageKey: "hangar.sync.identifyError",
            };
        }

        if (normalizedCode === 200) {
            if (payloadHandle) {
                return {
                    state: "logged_in",
                    messageKey: null,
                };
            }
            return {
                state: "login_required",
                messageKey: "hangar.sync.loginRequiredStatus",
            };
        }

        if (
            normalizedCode === 400 && errorText.includes("token not found") ||
            normalizedCode === 401 ||
            normalizedCode === 403
        ) {
            return {
                state: "login_required",
                messageKey: "hangar.sync.loginRequiredStatus",
            };
        }

        return {
            state: "error",
            messageKey: "hangar.sync.identifyError",
        };
    }

    return {
        addTransientExcludedShip,
        canQuickExcludeStepTarget,
        classifyHangarConnectResponse,
        classifyHangarIdentifyResponse,
        computeDisplayedRouteMetrics,
        isHangarBridgeSupportedOrigin,
    };
});
