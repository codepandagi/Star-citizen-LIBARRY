(function () {
    "use strict";

    const DEFAULT_NODE_WIDTH = 268;
    const DEFAULT_NODE_HEIGHT = 174;
    const DEFAULT_SHIP_WIDTH = 184;
    const DEFAULT_SHIP_HEIGHT = 82;
    const MAX_COMPACT_SUGGESTIONS = 5;
    const MIN_ZOOM = 0.55;
    const MAX_ZOOM = 1.45;
    const ZOOM_STEP = 0.1;
    const BRANCH_PALETTE = [
        "#0f766e",
        "#2563eb",
        "#7c3aed",
        "#db2777",
        "#059669",
        "#d97706",
        "#0891b2",
        "#be123c",
        "#4338ca",
        "#ea580c",
        "#16a34a",
        "#c026d3",
        "#0284c7",
        "#ca8a04",
        "#dc2626",
        "#65a30d",
        "#9333ea",
        "#0d9488",
        "#e11d48",
        "#4f46e5",
        "#f97316",
        "#14b8a6",
        "#a21caf",
        "#15803d",
    ];

    const state = {
        ships: [],
        graph: {
            nodes: [],
            edges: [],
            meta: null,
        },
        selectedAnchorNodeId: null,
        branchCandidates: [],
        branchCandidatesAnchorNodeId: null,
        branchCandidatesKind: "all",
        recommendKind: "all",
        formAnchorNodeId: null,
        activeInspectorTab: "manual",
        branchCounter: 0,
        edgeCounter: 0,
        actionHistory: [],
        redoHistory: [],
        suggestionsExpanded: false,
        manualHangarSelectionSync: false,
        pending: {
            generating: false,
            loadingCandidates: false,
            autoBuilding: false,
        },
        viewport: {
            zoom: 1,
            transform: null,
            didPan: false,
            zoomStartTransform: null,
            suppressClickUntil: 0,
        },
        pendingFocusNodeId: null,
        d3: {
            svg: null,
            edgeLayer: null,
            nodeLayer: null,
            zoom: null,
        },
        host: {
            embedded: false,
            payloadSignature: "",
        },
        ui: {
            editorFullscreen: false,
        },
    };

    const elements = {};

    function tr(key, vars = {}) {
        if (typeof window.wbT === "function") {
            return window.wbT(key, vars);
        }
        let text = String(key || "");
        Object.keys(vars).forEach((name) => {
            text = text.replaceAll(`{${name}}`, vars[name]);
        });
        return text;
    }

    function formatMoneyFromCents(cents) {
        const value = Number(cents || 0) / 100;
        return `$${value.toFixed(2)}`;
    }

    function escapeHtml(value) {
        return String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function getShipLabel(ship) {
        if (!ship) {
            return "";
        }
        const lang = typeof window.getWbCurrentLang === "function" ? window.getWbCurrentLang() : "zh";
        if (lang === "en") {
            return String(ship.name || ship.name_zh || "").trim();
        }
        return String(ship.name_zh || ship.name || "").trim();
    }

    function translateSourceLabel(sourceKey) {
        const normalized = String(sourceKey || "").trim();
        if (normalized === "手动 WB" || normalized === "Manual WB") {
            return tr("graph.source.manualWb");
        }
        if (normalized === "手动 CCU" || normalized === "Manual CCU") {
            return tr("graph.source.manualCcu");
        }
        if (normalized === "历史 WB" || normalized === "Historical WB") {
            return tr("graph.source.historyWb");
        }
        if (normalized === "涨价 CCU" || normalized === "Reprice CCU") {
            return tr("graph.source.repriceCcu");
        }
        if (normalized === "标准 CCU" || normalized === "Standard CCU") {
            return tr("graph.source.standardCcu");
        }
        if (normalized === "库存 WB" || normalized === "Hangar WB") {
            return tr("graph.source.hangarWb");
        }
        if (normalized === "库存 CCU" || normalized === "Hangar CCU") {
            return tr("graph.source.hangarCcu");
        }
        return normalized;
    }

    function getShipById(shipId) {
        return state.ships.find((item) => Number(item.id) === Number(shipId)) || null;
    }

    function getNodeTitle(node) {
        if (!node) {
            return "";
        }
        if (node.node_kind === "ship") {
            return getShipLabel(getShipById(getNodeOutputShipId(node))) || node.title || "";
        }
        const fromShip = getShipById(getNodeInputShipId(node));
        const toShip = getShipById(getNodeOutputShipId(node));
        const fromLabel = fromShip ? getShipLabel(fromShip) : (node.from_label || "");
        const toLabel = toShip ? getShipLabel(toShip) : (node.to_label || "");
        return fromLabel && toLabel ? `${fromLabel} → ${toLabel}` : (node.title || "");
    }

    function getNodeOutputLabel(node) {
        const outputShip = getShipById(getNodeOutputShipId(node));
        return outputShip ? getShipLabel(outputShip) : (node && node.to_label) || "";
    }

    function getCandidateTitle(candidate) {
        if (!candidate) {
            return "";
        }
        const fromShip = getShipById(candidate.from_id);
        const toShip = getShipById(candidate.to_id);
        const fromLabel = fromShip ? getShipLabel(fromShip) : (candidate.from_label || "");
        const toLabel = toShip ? getShipLabel(toShip) : (candidate.to_label || "");
        return fromLabel && toLabel ? `${fromLabel} → ${toLabel}` : (candidate.title || "");
    }

    function getNodeById(nodeId) {
        return state.graph.nodes.find((node) => node.id === nodeId) || null;
    }

    function isNodeInGraph(node) {
        return Boolean(node && state.graph.nodes.some((item) => item.id === node.id));
    }

    function getIncomingEdges(nodeId) {
        return state.graph.edges.filter((edge) => edge.to_node_id === nodeId);
    }

    function getOutgoingEdges(nodeId) {
        return state.graph.edges.filter((edge) => edge.from_node_id === nodeId);
    }

    function getNodeInputShipId(node) {
        if (!node) {
            return 0;
        }
        if (node.node_kind === "ship") {
            return node.node_role === "end" ? Number(node.ship_id || node.output_ship_id || 0) : 0;
        }
        return Number(node.from_id || node.ship_id || 0);
    }

    function getNodeOutputShipId(node) {
        if (!node) {
            return 0;
        }
        if (node.node_kind === "ship") {
            return Number(node.output_ship_id || node.ship_id || 0);
        }
        return Number(node.output_ship_id || node.to_id || 0);
    }

    function getNodeOutputMsrpCents(node) {
        const shipId = getNodeOutputShipId(node);
        const ship = state.ships.find((item) => Number(item.id) === Number(shipId));
        if (ship) {
            return Number(ship.msrp_cents || 0);
        }
        return Number(node && node.msrp_cents ? node.msrp_cents : 0);
    }

    function hasEdge(fromNodeId, toNodeId) {
        return state.graph.edges.some((edge) => edge.from_node_id === fromNodeId && edge.to_node_id === toNodeId);
    }

    function getSegmentKey(fromId, toId) {
        return `${Number(fromId || 0)}:${Number(toId || 0)}`;
    }

    function getExistingSegmentKeys() {
        const keys = new Set();
        state.graph.nodes.forEach((node) => {
            if (node.node_kind !== "upgrade") {
                return;
            }
            keys.add(getSegmentKey(getNodeInputShipId(node), getNodeOutputShipId(node)));
        });
        return keys;
    }

    function ensureLayoutSize(node) {
        const width = node.node_kind === "ship" ? DEFAULT_SHIP_WIDTH : DEFAULT_NODE_WIDTH;
        const height = node.node_kind === "ship" ? DEFAULT_SHIP_HEIGHT : DEFAULT_NODE_HEIGHT;
        if (!node.layout) {
            node.layout = { left: 0, top: 0, width, height };
            return;
        }
        node.layout.width = Number(node.layout.width || width);
        node.layout.height = Number(node.layout.height || height);
        node.layout.left = Number.isFinite(node.layout.left) ? node.layout.left : 0;
        node.layout.top = Number.isFinite(node.layout.top) ? node.layout.top : 0;
    }

    function getCurrentPayloadBase() {
        if (!state.host.embedded || typeof window.getWbGraphContext !== "function") {
            throw new Error(tr("graph.error.hostRequired"));
        }
        const context = window.getWbGraphContext();
        state.ships = Array.isArray(context.ships) ? context.ships.slice() : state.ships;
        return { ...context.payload };
    }

    function getPayloadSignature(payload) {
        try {
            return JSON.stringify(payload || {});
        } catch (error) {
            return "";
        }
    }

    function setValidationState(message, level) {
        if (!elements.validationBox) {
            return;
        }
        elements.validationBox.classList.remove("is-success", "is-warning", "is-danger");
        if (level !== "danger" || !message) {
            elements.validationBox.textContent = "";
            elements.validationBox.classList.add("is-hidden");
            return;
        }
        elements.validationBox.textContent = message;
        elements.validationBox.classList.remove("is-hidden");
        elements.validationBox.classList.add("is-danger");
    }

    function setLoadingState(type, isLoading) {
        state.pending[type] = isLoading;
        elements.generateGraphBtn.disabled = state.pending.generating;
        elements.generateGraphBtn.textContent = state.pending.generating ? tr("calc.loading") : tr("graph.generate");
    }

    function getSelectableTargetShips(minMsrpCents) {
        let maxMsrpCents = Infinity;
        let excludedShipIds = new Set();

        try {
            const payload = getCurrentPayloadBase();
            maxMsrpCents = Number(payload.wb_max_msrp_cents || 0) > 0
                ? Number(payload.wb_max_msrp_cents || 0)
                : Infinity;
            excludedShipIds = new Set((payload.excluded_ship_ids || []).map((shipId) => Number(shipId)));
        } catch (error) {
            maxMsrpCents = Infinity;
            excludedShipIds = new Set();
        }

        return state.ships
            .filter((ship) => {
                const shipId = Number(ship.id || 0);
                const shipMsrpCents = Number(ship.msrp_cents || 0);
                if (shipMsrpCents <= Number(minMsrpCents || 0)) {
                    return false;
                }
                if (shipMsrpCents > maxMsrpCents) {
                    return false;
                }
                if (excludedShipIds.has(shipId)) {
                    return false;
                }
                return true;
            })
            .sort((left, right) => Number(left.msrp_cents || 0) - Number(right.msrp_cents || 0));
    }

    function getShipOptionsHtml(minMsrpCents, selectedShipId) {
        return [`<option value="">${escapeHtml(tr("graph.option.chooseShip"))}</option>`]
            .concat(
                getSelectableTargetShips(minMsrpCents)
                    .map((ship) => {
                        const selected = Number(selectedShipId || 0) === Number(ship.id) ? " selected" : "";
                        return `<option value="${ship.id}"${selected}>${escapeHtml(getShipLabel(ship))} / ${escapeHtml(ship.name)} / ${formatMoneyFromCents(ship.msrp_cents)}</option>`;
                    })
            )
            .join("");
    }

    function getHangarShipLabel(item, fieldPrefix) {
        const shipId = Number(item && item[`${fieldPrefix}_ship_id`] || 0);
        const ship = getShipById(shipId);
        if (ship) {
            return getShipLabel(ship);
        }
        const nameZh = item && item[`${fieldPrefix}_name_zh`];
        const name = item && item[`${fieldPrefix}_name`];
        return String(nameZh || name || "").trim();
    }

    function getAvailableHangarItemsForAnchor(anchorNode) {
        if (!anchorNode) {
            return [];
        }
        const anchorShipId = getNodeOutputShipId(anchorNode);
        const minMsrp = getNodeOutputMsrpCents(anchorNode);
        const selectableShipIds = new Set(getSelectableTargetShips(minMsrp).map((ship) => Number(ship.id)));

        try {
            const payload = getCurrentPayloadBase();
            return (payload.hangar_items || []).filter((item) => {
                const fromShipId = Number(item && item.from_ship_id || 0);
                const toShipId = Number(item && item.to_ship_id || 0);
                if (!fromShipId || !toShipId) {
                    return false;
                }
                if (fromShipId !== Number(anchorShipId || 0)) {
                    return false;
                }
                return selectableShipIds.has(toShipId);
            });
        } catch (error) {
            return [];
        }
    }

    function getHangarOptionsHtml(items, selectedValue) {
        const optionList = [`<option value="">${escapeHtml(tr("graph.manual.hangarPlaceholder"))}</option>`];
        items.forEach((item, index) => {
            const fromLabel = getHangarShipLabel(item, "from");
            const toLabel = getHangarShipLabel(item, "to");
            const sourceLabel = item && item.isWB ? tr("graph.source.hangarWb") : tr("graph.source.hangarCcu");
            const selected = String(selectedValue || "") === String(index) ? " selected" : "";
            optionList.push(
                `<option value="${index}"${selected}>${escapeHtml(sourceLabel)} / ${escapeHtml(fromLabel)} → ${escapeHtml(toLabel)} / ${formatMoneyFromCents(item && item.price_cents)}</option>`
            );
        });
        return optionList.join("");
    }

    function getSelectedManualHangarItem(anchorNode) {
        if (!elements.manualHangarSelect) {
            return null;
        }
        const selectedIndex = elements.manualHangarSelect.value;
        if (selectedIndex === "") {
            return null;
        }
        const hangarItems = getAvailableHangarItemsForAnchor(anchorNode);
        return hangarItems[Number(selectedIndex)] || null;
    }

    function applyManualHangarSelection() {
        const anchorNode = getNodeById(state.selectedAnchorNodeId);
        const hangarItem = getSelectedManualHangarItem(anchorNode);
        if (!anchorNode || !hangarItem) {
            return;
        }

        state.manualHangarSelectionSync = true;
        elements.manualTargetShipSelect.value = String(Number(hangarItem.to_ship_id || 0) || "");
        elements.manualCostInput.value = (Number(hangarItem.price_cents || 0) / 100).toFixed(2);
        elements.manualUsedWbInput.checked = !!hangarItem.isWB;
        state.manualHangarSelectionSync = false;
    }

    function clearManualHangarSelectionOnManualEdit() {
        if (state.manualHangarSelectionSync || !elements.manualHangarSelect) {
            return;
        }
        if (elements.manualHangarSelect.value !== "") {
            elements.manualHangarSelect.value = "";
        }
    }

    function getDefaultAutoTargetShip(anchorNode) {
        const anchorMsrp = getNodeOutputMsrpCents(anchorNode);
        const primaryTargetNode = state.graph.nodes.find((node) => node.node_role === "end") || null;
        const selectableShips = getSelectableTargetShips(anchorMsrp);
        const selectableShipIds = new Set(selectableShips.map((ship) => Number(ship.id)));
        if (primaryTargetNode && Number(primaryTargetNode.msrp_cents || 0) > anchorMsrp) {
            const primaryTargetShipId = getNodeOutputShipId(primaryTargetNode);
            if (selectableShipIds.has(Number(primaryTargetShipId || 0))) {
                return primaryTargetShipId;
            }
        }
        const nextShip = selectableShips[0];
        return nextShip ? Number(nextShip.id) : 0;
    }

    function getGraphStats() {
        const startNodeId = state.graph.meta ? state.graph.meta.start_node_id : null;
        const endNodeId = state.graph.meta ? state.graph.meta.end_node_id : null;
        const adjacency = new Map();
        const reverseAdjacency = new Map();

        state.graph.nodes.forEach((node) => {
            adjacency.set(node.id, []);
            reverseAdjacency.set(node.id, []);
        });

        state.graph.edges.forEach((edge) => {
            if (!adjacency.has(edge.from_node_id) || !reverseAdjacency.has(edge.to_node_id)) {
                return;
            }
            adjacency.get(edge.from_node_id).push(edge.to_node_id);
            reverseAdjacency.get(edge.to_node_id).push(edge.from_node_id);
        });

        function collectReachable(seedNodeId, map) {
            const visited = new Set();
            if (!seedNodeId || !map.has(seedNodeId)) {
                return visited;
            }
            const queue = [seedNodeId];
            visited.add(seedNodeId);
            while (queue.length) {
                const nodeId = queue.shift();
                (map.get(nodeId) || []).forEach((nextNodeId) => {
                    if (!visited.has(nextNodeId)) {
                        visited.add(nextNodeId);
                        queue.push(nextNodeId);
                    }
                });
            }
            return visited;
        }

        const reachableFromStart = collectReachable(startNodeId, adjacency);
        const canReachEnd = collectReachable(endNodeId, reverseAdjacency);

        const completeCostMemo = new Map();
        const visiting = new Set();
        function calcCost(nodeId) {
            if (nodeId === endNodeId) {
                return 0;
            }
            if (completeCostMemo.has(nodeId)) {
                return completeCostMemo.get(nodeId);
            }
            if (visiting.has(nodeId)) {
                return Infinity;
            }
            visiting.add(nodeId);
            let best = Infinity;
            (adjacency.get(nodeId) || []).forEach((nextNodeId) => {
                const nextNode = getNodeById(nextNodeId);
                if (!nextNode) {
                    return;
                }
                const nextCost = calcCost(nextNodeId);
                if (!Number.isFinite(nextCost)) {
                    return;
                }
                const ownCost = nextNode.node_kind === "upgrade" ? Number(nextNode.price_cents || 0) : 0;
                best = Math.min(best, ownCost + nextCost);
            });
            visiting.delete(nodeId);
            completeCostMemo.set(nodeId, best);
            return best;
        }

        return {
            startNodeId,
            endNodeId,
            adjacency,
            reverseAdjacency,
            reachableFromStart,
            canReachEnd,
            hasCompletePath: Boolean(startNodeId && endNodeId && reachableFromStart.has(endNodeId)),
            cheapestCompleteCostCents: startNodeId ? calcCost(startNodeId) : Infinity,
        };
    }

    function updateSummary() {
        if (!elements.summaryTotalCost || !elements.summaryDirectCost || !elements.summarySavings) {
            return;
        }
        const summary = (state.graph.meta && state.graph.meta.summary) || {};
        const directCost = Number(summary.direct_cost_cents || 0);
        const graphStats = getGraphStats();
        const totalCost = Number.isFinite(graphStats.cheapestCompleteCostCents) ? graphStats.cheapestCompleteCostCents : null;
        const savings = totalCost != null ? directCost - totalCost : null;

        elements.summaryTotalCost.textContent = totalCost != null ? formatMoneyFromCents(totalCost) : "-";
        elements.summaryDirectCost.textContent = directCost ? formatMoneyFromCents(directCost) : "-";
        elements.summarySavings.textContent = savings != null ? formatMoneyFromCents(savings) : "-";
    }

    function updateAnchorSummary() {
        if (!elements.anchorSummary || !elements.anchorModePill) {
            return;
        }
        const anchorNode = getNodeById(state.selectedAnchorNodeId);
        if (!anchorNode) {
            elements.anchorSummary.textContent = tr("graph.anchor.empty");
            elements.anchorModePill.textContent = tr("graph.unselected");
            return;
        }

        const incomingCount = getIncomingEdges(anchorNode.id).length;
        const outgoingCount = getOutgoingEdges(anchorNode.id).length;
        const outputShip = getShipById(getNodeOutputShipId(anchorNode));
        const anchorTitle = getNodeTitle(anchorNode);

        if (anchorNode.node_kind === "ship") {
            const role = anchorNode.node_role === "start" ? tr("graph.anchor.start") : tr("graph.anchor.end");
            elements.anchorSummary.innerHTML = [
                `<strong>${escapeHtml(anchorTitle)}</strong>`,
                escapeHtml(tr("graph.anchor.shipNode", { role })),
                escapeHtml(tr("graph.anchor.edgeCounts", { incoming: incomingCount, outgoing: outgoingCount })),
                escapeHtml(tr("graph.anchor.shipHint"))
            ].join("<br>");
        } else {
            elements.anchorSummary.innerHTML = [
                `<strong>${escapeHtml(anchorTitle)}</strong>`,
                escapeHtml(tr("graph.anchor.currentOutput", { ship: outputShip ? getShipLabel(outputShip) : anchorNode.to_label || "" })),
                escapeHtml(tr("graph.anchor.sourcePaid", { source: translateSourceLabel(anchorNode.subtitle || ""), cost: formatMoneyFromCents(anchorNode.price_cents) })),
                escapeHtml(tr("graph.anchor.edgeCounts", { incoming: incomingCount, outgoing: outgoingCount }))
            ].join("<br>");
        }

        elements.anchorModePill.textContent = outgoingCount > 0 ? tr("graph.anchor.expanded") : tr("graph.anchor.canExtend");
    }

    function updateHistoryButtonState() {
        if (!elements.undoGraphBtn || !elements.redoGraphBtn) {
            return;
        }
        elements.undoGraphBtn.disabled = state.actionHistory.length === 0;
        elements.redoGraphBtn.disabled = state.redoHistory.length === 0;
        elements.undoGraphBtn.textContent = state.actionHistory.length ? tr("graph.undo.added") : tr("graph.undo.default");
        elements.redoGraphBtn.textContent = state.redoHistory.length ? tr("graph.redo.added") : tr("graph.redo.default");
    }

    function updateFullscreenButtonState() {
        if (!elements.graphFullscreenBtn) {
            return;
        }
        const isFullscreen = state.ui.editorFullscreen;
        elements.graphFullscreenBtn.textContent = isFullscreen ? tr("graph.fullscreen.exit") : tr("graph.fullscreen.enter");
        elements.graphFullscreenBtn.setAttribute("aria-pressed", isFullscreen ? "true" : "false");
        elements.graphFullscreenBtn.setAttribute("title", isFullscreen ? tr("graph.fullscreen.exit") : tr("graph.fullscreen.enter"));
    }

    function refreshGraphAfterViewportChange() {
        window.requestAnimationFrame(function () {
            if (state.graph.nodes.length) {
                renderGraph();
                validateGraph();
                return;
            }
            renderGraph();
        });
    }

    function setGraphEditorFullscreen(isFullscreen) {
        state.ui.editorFullscreen = !!isFullscreen;
        elements.graphResultPanel?.classList.toggle("is-editor-fullscreen", state.ui.editorFullscreen);
        document.body.classList.toggle("graph-editor-fullscreen-active", state.ui.editorFullscreen);
        updateFullscreenButtonState();
        refreshGraphAfterViewportChange();
    }

    function toggleGraphEditorFullscreen() {
        setGraphEditorFullscreen(!state.ui.editorFullscreen);
    }

    function pushGraphAction(action) {
        state.actionHistory.push(action);
        state.redoHistory = [];
        updateHistoryButtonState();
    }

    function getPrimaryNodes() {
        const primaryIds = state.graph.meta && Array.isArray(state.graph.meta.primary_node_ids)
            ? state.graph.meta.primary_node_ids
            : [];
        if (primaryIds.length) {
            return primaryIds.map(getNodeById).filter(Boolean);
        }
        return state.graph.nodes
            .filter((node) => node.path_kind !== "branch")
            .sort((left, right) => Number(left.primary_index || 0) - Number(right.primary_index || 0));
    }

    function getTreeChildEdges(parentNodeId) {
        return getOutgoingEdges(parentNodeId)
            .filter((edge) => {
                const toNode = getNodeById(edge.to_node_id);
                const firstIncomingEdge = toNode ? getIncomingEdges(toNode.id)[0] : null;
                return Boolean(toNode && firstIncomingEdge && firstIncomingEdge.id === edge.id);
            })
            .sort((left, right) => {
                const leftNode = getNodeById(left.to_node_id);
                const rightNode = getNodeById(right.to_node_id);
                const leftIsPrimary = leftNode && leftNode.path_kind !== "branch" ? 0 : 1;
                const rightIsPrimary = rightNode && rightNode.path_kind !== "branch" ? 0 : 1;
                if (leftIsPrimary !== rightIsPrimary) {
                    return leftIsPrimary - rightIsPrimary;
                }
                return Number((leftNode && (leftNode.primary_index || leftNode.branch_order)) || 0)
                    - Number((rightNode && (rightNode.primary_index || rightNode.branch_order)) || 0);
            });
    }

    function collectTreeEdgeKeys(parentNodeId, keys, visited) {
        if (!parentNodeId || visited.has(parentNodeId)) {
            return keys;
        }
        visited.add(parentNodeId);
        getTreeChildEdges(parentNodeId).forEach((edge) => {
            keys.add(`${edge.from_node_id}->${edge.to_node_id}`);
            collectTreeEdgeKeys(edge.to_node_id, keys, visited);
        });
        return keys;
    }

    function getNodeDepth(nodeId, memo) {
        if (!nodeId) {
            return 0;
        }
        if (memo.has(nodeId)) {
            return memo.get(nodeId);
        }
        const incoming = getIncomingEdges(nodeId)
            .map((edge) => getNodeById(edge.from_node_id))
            .filter(Boolean);
        if (!incoming.length) {
            memo.set(nodeId, 0);
            return 0;
        }
        const depth = 1 + Math.max(...incoming.map((node) => getNodeDepth(node.id, memo)));
        memo.set(nodeId, depth);
        return depth;
    }

    function getBranchRootNode(node) {
        let current = node;
        const visited = new Set();
        while (current && current.path_kind === "branch" && !visited.has(current.id)) {
            visited.add(current.id);
            const incomingEdge = getIncomingEdges(current.id)[0];
            const parentNode = incomingEdge ? getNodeById(incomingEdge.from_node_id) : null;
            if (!parentNode || parentNode.path_kind !== "branch") {
                return current;
            }
            current = parentNode;
        }
        return node;
    }

    function getBranchColor(node) {
        if (!node || node.path_kind !== "branch") {
            return "#c26d2d";
        }
        const rootNode = getBranchRootNode(node);
        const order = Number((rootNode && rootNode.branch_order) || node.branch_order || 1);
        return BRANCH_PALETTE[Math.abs(order - 1) % BRANCH_PALETTE.length];
    }

    function getEdgeColor(edgeItem) {
        if (!edgeItem || edgeItem.edge.edge_kind === "primary") {
            return null;
        }
        if (edgeItem.toNode && edgeItem.toNode.path_kind === "branch") {
            return getBranchColor(edgeItem.toNode);
        }
        if (edgeItem.fromNode && edgeItem.fromNode.path_kind === "branch") {
            return getBranchColor(edgeItem.fromNode);
        }
        return null;
    }

    function layoutGraphTree() {
        const columnWidth = 360;
        const rowHeight = 244;
        const originX = 150;
        const originY = 90;
        const primaryNodes = getPrimaryNodes();
        const layoutMap = new Map();
        const visited = new Set();
        let nextColumn = 1;

        primaryNodes.forEach((node, index) => {
            ensureLayoutSize(node);
            node.layout.left = originX + (DEFAULT_NODE_WIDTH - node.layout.width) / 2;
            node.layout.top = originY + index * rowHeight;
            layoutMap.set(node.id, { column: 0, row: index });
        });

        function placeBranchChildren(parentNode) {
            const parentLayout = layoutMap.get(parentNode.id);
            if (!parentLayout || visited.has(parentNode.id)) {
                return;
            }
            visited.add(parentNode.id);

            const branchChildren = getTreeChildEdges(parentNode.id)
                .map((edge) => getNodeById(edge.to_node_id))
                .filter((node) => node && node.path_kind === "branch")
                .sort((left, right) => Number(left.branch_order || 0) - Number(right.branch_order || 0));

            branchChildren.forEach((childNode, childIndex) => {
                if (layoutMap.has(childNode.id)) {
                    return;
                }
                ensureLayoutSize(childNode);
                const shouldContinueColumn = parentNode.path_kind === "branch" && childIndex === 0;
                const column = shouldContinueColumn ? parentLayout.column : nextColumn;
                if (!shouldContinueColumn) {
                    nextColumn += 1;
                }
                const row = parentLayout.row + 1;
                childNode.branch_depth = row;
                childNode.layout.left = originX + column * columnWidth + (DEFAULT_NODE_WIDTH - childNode.layout.width) / 2;
                childNode.layout.top = originY + row * rowHeight;
                layoutMap.set(childNode.id, { column, row });
                placeBranchChildren(childNode);
            });
        }

        primaryNodes.forEach(placeBranchChildren);

        state.graph.nodes
            .filter((node) => node.path_kind === "branch" && !layoutMap.has(node.id))
            .sort((left, right) => Number(left.branch_order || 0) - Number(right.branch_order || 0))
            .forEach((node) => {
                const incomingEdge = getIncomingEdges(node.id)[0];
                const parentLayout = incomingEdge ? layoutMap.get(incomingEdge.from_node_id) : null;
                ensureLayoutSize(node);
                const column = nextColumn;
                nextColumn += 1;
                const row = parentLayout ? parentLayout.row + 1 : Math.max(1, getNodeDepth(node.id, new Map()));
                node.branch_depth = row;
                node.layout.left = originX + column * columnWidth + (DEFAULT_NODE_WIDTH - node.layout.width) / 2;
                node.layout.top = originY + row * rowHeight;
                layoutMap.set(node.id, { column, row });
                placeBranchChildren(node);
            });

        const maxRight = state.graph.nodes.reduce((maxValue, node) => Math.max(maxValue, node.layout.left + node.layout.width), 0);
        const maxBottom = state.graph.nodes.reduce((maxValue, node) => Math.max(maxValue, node.layout.top + node.layout.height), 0);
        return {
            width: Math.max(maxRight + 420, elements.graphStage.clientWidth || 960),
            height: Math.max(maxBottom + 260, elements.graphStage.clientHeight || 640),
        };
    }

    function buildNodeHtml(node) {
        const nodeTypeLabel = node.node_kind === "ship"
            ? (node.node_role === "start" ? tr("graph.node.type.start") : tr("graph.node.type.end"))
            : (node.used_wb ? tr("graph.node.type.discount") : tr("graph.node.type.standard"));
        const nodeStyle = node.path_kind === "branch" ? ` style="--branch-color: ${getBranchColor(node)}"` : "";
        const nodeClasses = [
            "graph-node",
            node.node_kind === "ship" ? "graph-node-ship" : "",
            node.node_role === "start" ? "node-start" : "",
            node.node_role === "end" ? "node-end" : "",
            node.path_kind === "branch" ? "is-branch" : "",
            state.selectedAnchorNodeId === node.id ? "is-selected" : "",
            node.node_role === "normal" && getOutgoingEdges(node.id).length === 0 ? "is-leaf" : "",
        ].filter(Boolean).join(" ");
        const nodeDetailsHtml = node.node_kind === "ship" ? "" : `
            <div class="graph-node-details">
                <span><em>${escapeHtml(tr("graph.node.detail.start"))}</em><strong>${formatMoneyFromCents(node.from_msrp_cents || 0)}</strong></span>
                <span><em>${escapeHtml(tr("graph.node.detail.target"))}</em><strong>${formatMoneyFromCents(node.msrp_cents || 0)}</strong></span>
                <span><em>${escapeHtml(tr("graph.node.detail.direct"))}</em><strong>${formatMoneyFromCents(node.standard_cost_cents || 0)}</strong></span>
                <span><em>${escapeHtml(tr("graph.node.detail.savings"))}</em><strong>${formatMoneyFromCents(node.savings_cents || 0)}</strong></span>
            </div>
        `;
        const subtitle = node.node_kind === "ship"
            ? (node.subtitle || tr("graph.node.fallback"))
            : `${translateSourceLabel(node.subtitle || "")} · ${getNodeOutputLabel(node)}`;
        const displayTitle = getNodeTitle(node);
        let badgeHtml = "";
        if (node.cum_price_cents != null && (node.node_role === "end" || (node.node_role === "normal" && getOutgoingEdges(node.id).length === 0))) {
            const isBranch = node.path_kind === "branch";
            const badgeClass = isBranch ? "node-cumulative-badge branch-badge" : "node-cumulative-badge primary-badge";
            const labelCost = tr("graph.node.cumCost", { defaultValue: "累计花费:" });
            const labelSave = tr("graph.node.cumSave", { defaultValue: "累计节省:" });
            badgeHtml = `
                <div class="${badgeClass}">
                    <span>${escapeHtml(labelCost)} <strong>${formatMoneyFromCents(node.cum_price_cents)}</strong></span>
                    <span class="divider">|</span>
                    <span>${escapeHtml(labelSave)} <strong>${formatMoneyFromCents(node.cum_savings_cents)}</strong></span>
                </div>
            `;
        }

        return `
            <button class="${nodeClasses}" type="button" data-node-id="${escapeHtml(node.id)}"${nodeStyle}>
                <div class="graph-node-topline">
                    <span class="graph-node-kicker">${escapeHtml(nodeTypeLabel)}</span>
                    <span class="graph-node-cost">${node.node_kind === "ship" ? formatMoneyFromCents(node.msrp_cents) : formatMoneyFromCents(node.price_cents)}</span>
                </div>
                <div class="graph-node-title">${escapeHtml(displayTitle)}</div>
                <div class="graph-node-subtitle">${escapeHtml(subtitle)}</div>
                ${nodeDetailsHtml}
            </button>
            ${badgeHtml}
        `;
    }

    function bindDomNodeClicks() {
        elements.graphViewport.querySelectorAll("[data-node-id]").forEach((nodeElement) => {
            nodeElement.addEventListener("click", function (event) {
                event.preventDefault();
                event.stopPropagation();
                handleAnchorSelection(nodeElement.dataset.nodeId);
            });
        });
    }

    function ensureD3Canvas(canvasSize) {
        if (!window.d3) {
            return false;
        }
        elements.graphViewport.innerHTML = "";
        const width = Math.max((canvasSize && canvasSize.width) || 0, elements.graphStage.clientWidth, 960);
        const height = Math.max((canvasSize && canvasSize.height) || 0, elements.graphStage.clientHeight, 640);
        const svg = d3.select(elements.graphViewport)
            .append("svg")
            .attr("class", "graph-d3-svg")
            .attr("width", width)
            .attr("height", height);
        const zoomLayer = svg.append("g").attr("class", "graph-d3-zoom-layer");
        state.d3.edgeLayer = zoomLayer.append("g").attr("class", "graph-d3-edge-layer");
        state.d3.nodeLayer = d3.select(elements.graphViewport)
            .append("div")
            .attr("class", "graph-d3-node-layer")
            .style("width", `${width}px`)
            .style("height", `${height}px`);
        state.d3.svg = svg;
        state.d3.zoom = d3.zoom()
            .scaleExtent([MIN_ZOOM, MAX_ZOOM])
            .on("start", function (event) {
                state.viewport.didPan = false;
                state.viewport.zoomStartTransform = event.transform;
                if (event.sourceEvent && event.sourceEvent.type !== "wheel") {
                    elements.graphStage.classList.add("is-panning");
                }
            })
            .on("zoom", function (event) {
                state.viewport.transform = event.transform;
                state.viewport.zoom = event.transform.k;
                zoomLayer.attr("transform", event.transform);
                state.d3.nodeLayer.style("transform", `translate(${event.transform.x}px, ${event.transform.y}px) scale(${event.transform.k})`);
                state.d3.nodeLayer.style("transform-origin", "0 0");
                syncZoomReadout();
                repositionActiveInspector();
            })
            .on("end", function (event) {
                const start = state.viewport.zoomStartTransform;
                const current = event.transform;
                const moved = start
                    ? Math.abs(current.x - start.x) > 3 || Math.abs(current.y - start.y) > 3 || Math.abs(current.k - start.k) > 0.001
                    : false;
                if (moved) {
                    state.viewport.didPan = true;
                    state.viewport.suppressClickUntil = Date.now() + 120;
                }
                state.viewport.zoomStartTransform = null;
                elements.graphStage.classList.remove("is-panning");
                window.setTimeout(function () {
                    state.viewport.didPan = false;
                }, 140);
            });
        svg.call(state.d3.zoom);
        if (state.viewport.transform) {
            svg.call(state.d3.zoom.transform, state.viewport.transform);
        }
        return true;
    }

    function syncZoomReadout() {
        elements.zoomReadout.textContent = `${Math.round((state.viewport.zoom || 1) * 100)}%`;
    }

    function refreshEmbeddedContext() {
        if (!state.host.embedded || typeof window.getWbGraphContext !== "function") {
            return;
        }
        try {
            const context = window.getWbGraphContext({ allowIncomplete: true });
            if (Array.isArray(context.ships)) {
                state.ships = context.ships.slice();
            }
        } catch (error) {
            if (state.graph.nodes.length) {
                setValidationState(error.message || tr("graph.error.baseSettings"), "warning");
            }
        }
    }

    function hasEmbeddedPayloadChanged() {
        if (!state.host.embedded || !state.host.payloadSignature || !state.graph.nodes.length) {
            return false;
        }
        try {
            return getPayloadSignature(getCurrentPayloadBase()) !== state.host.payloadSignature;
        } catch (error) {
            return true;
        }
    }

    function getNodeCenter(node) {
        ensureLayoutSize(node);
        return {
            x: node.layout.left + (node.layout.width / 2),
            y: node.layout.top + (node.layout.height / 2),
        };
    }

    function createElbowPath(fromNode, toNode) {
        const fromCenter = getNodeCenter(fromNode);
        const toCenter = getNodeCenter(toNode);
        const fromBottom = fromNode.layout.top + fromNode.layout.height;
        const toTop = toNode.layout.top;
        const middleY = fromBottom + ((toTop - fromBottom) / 2);
        if (Math.abs(fromCenter.x - toCenter.x) < 2) {
            return `M ${fromCenter.x} ${fromBottom} L ${toCenter.x} ${toTop}`;
        }
        return `M ${fromCenter.x} ${fromBottom} L ${fromCenter.x} ${middleY} L ${toCenter.x} ${middleY} L ${toCenter.x} ${toTop}`;
    }

    function renderEdges(treeEdgeKeys) {
        const edgeItems = state.graph.edges
            .map((edge) => ({
                edge,
                fromNode: getNodeById(edge.from_node_id),
                toNode: getNodeById(edge.to_node_id),
                isTree: treeEdgeKeys.has(`${edge.from_node_id}->${edge.to_node_id}`),
            }))
            .filter((item) => item.fromNode && item.toNode);

        state.d3.edgeLayer.selectAll("path")
            .data(edgeItems, (item) => item.edge.id)
            .join("path")
            .style("stroke", getEdgeColor)
            .attr("class", (item) => {
                const related = item.edge.from_node_id === state.selectedAnchorNodeId || item.edge.to_node_id === state.selectedAnchorNodeId;
                return [
                    item.edge.edge_kind === "primary" ? "graph-edge-primary" : "graph-edge-branch",
                    related ? "graph-edge-selected" : "",
                ].filter(Boolean).join(" ");
            })
            .attr("d", (item) => createElbowPath(item.fromNode, item.toNode));
    }

    function renderNodes() {
        const nodes = state.graph.nodes.map((node) => {
            ensureLayoutSize(node);
            return node;
        });
        const selection = state.d3.nodeLayer.selectAll(".graph-node-wrap")
            .data(nodes, (node) => node.id);

        selection.join(
            (enter) => enter.append("div")
                .attr("class", "graph-node-wrap")
                .html((node) => buildNodeHtml(node)),
            (update) => update.html((node) => buildNodeHtml(node)),
            (exit) => exit.remove()
        )
            .style("left", (node) => `${node.layout.left}px`)
            .style("top", (node) => `${node.layout.top}px`)
            .style("width", (node) => `${node.layout.width}px`)
            .style("height", (node) => `${node.layout.height}px`);
        bindDomNodeClicks();
    }

    function applyInitialTransform() {
        if (!state.d3.svg || !state.d3.zoom) {
            return;
        }
        const focusNode = getNodeById(state.pendingFocusNodeId);
        if (focusNode) {
            const center = getNodeCenter(focusNode);
            const zoom = state.viewport.zoom || 1;
            const nextTransform = d3.zoomIdentity
                .translate((elements.graphStage.clientWidth / 2) - center.x * zoom, (elements.graphStage.clientHeight / 2) - center.y * zoom)
                .scale(zoom);
            state.d3.svg.call(state.d3.zoom.transform, nextTransform);
            state.pendingFocusNodeId = null;
            return;
        }
        if (!state.viewport.transform) {
            state.d3.svg.call(state.d3.zoom.transform, d3.zoomIdentity.translate(80, 40).scale(1));
        }
    }

    function calculateCumulativeValues() {
        const rootNodeId = state.graph.meta && state.graph.meta.start_node_id;
        if (!rootNodeId) return;

        state.graph.nodes.forEach(node => {
            node.cum_price_cents = null;
            node.cum_savings_cents = null;
        });

        const rootNode = getNodeById(rootNodeId);
        if (rootNode) {
            rootNode.cum_price_cents = 0;
            rootNode.cum_savings_cents = 0;
        }

        const queue = [rootNodeId];
        const visited = new Set([rootNodeId]);

        while (queue.length > 0) {
            const currId = queue.shift();
            const currNode = getNodeById(currId);
            if (!currNode) continue;

            const outEdges = getOutgoingEdges(currId);
            outEdges.forEach(edge => {
                const nextId = edge.to_node_id;
                const nextNode = getNodeById(nextId);
                if (nextNode && !visited.has(nextId)) {
                    visited.add(nextId);
                    const stepPrice = nextNode.node_kind === "upgrade" ? Number(nextNode.price_cents || 0) : 0;
                    const stepSavings = nextNode.node_kind === "upgrade" ? Number(nextNode.savings_cents || 0) : 0;
                    nextNode.cum_price_cents = currNode.cum_price_cents + stepPrice;
                    nextNode.cum_savings_cents = currNode.cum_savings_cents + stepSavings;
                    queue.push(nextId);
                }
            });
        }
    }

    function repositionActiveInspector() {
        const anchorNode = getNodeById(state.selectedAnchorNodeId);
        if (anchorNode) {
            positionInspector(anchorNode);
        }
    }

    function renderGraph() {
        elements.graphPlaceholder.classList.toggle("is-hidden", state.graph.nodes.length > 0);
        if (!state.graph.nodes.length) {
            elements.graphViewport.innerHTML = "";
            state.d3.svg = null;
            state.d3.edgeLayer = null;
            state.d3.nodeLayer = null;
            state.d3.zoom = null;
            updateSummary();
            updateAnchorSummary();
            updateHistoryButtonState();
            renderInspector();
            return;
        }

        state.graph.nodes.forEach(ensureLayoutSize);
        calculateCumulativeValues();
        const canvasSize = layoutGraphTree();
        if (!ensureD3Canvas(canvasSize)) {
            if (state.graph.nodes.length && !window.d3) {
                setValidationState(tr("graph.error.d3"), "danger");
            }
            updateSummary();
            updateAnchorSummary();
            updateHistoryButtonState();
            renderInspector();
            return;
        }

        const rootNodeId = (state.graph.meta && state.graph.meta.start_node_id) || (state.graph.nodes[0] && state.graph.nodes[0].id);
        renderEdges(collectTreeEdgeKeys(rootNodeId, new Set(), new Set()));
        renderNodes();
        applyInitialTransform();
        syncZoomReadout();
        updateSummary();
        updateAnchorSummary();
        updateHistoryButtonState();
        renderInspector();
    }

    function focusNodeInGraph(nodeId) {
        state.pendingFocusNodeId = nodeId || null;
        renderGraph();
    }

    function selectAndFocusNode(nodeId) {
        state.pendingFocusNodeId = nodeId || null;
        handleAnchorSelection(nodeId);
    }

    function preserveViewportAfterDataChange() {
        state.pendingFocusNodeId = null;
        renderGraph();
    }

    function getGraphExportFileName() {
        const now = new Date();
        const pad = (value) => String(value).padStart(2, "0");
        return `wb-graph-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.png`;
    }

    function getGraphExportDateText() {
        const now = new Date();
        const pad = (value) => String(value).padStart(2, "0");
        return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    }

    function buildGraphExportSummaryHtml() {
        const summary = (state.graph.meta && state.graph.meta.summary) || {};
        const directCost = Number(summary.direct_cost_cents || 0);
        const graphStats = getGraphStats();
        const totalCost = Number.isFinite(graphStats.cheapestCompleteCostCents) ? graphStats.cheapestCompleteCostCents : null;
        const savings = totalCost != null ? directCost - totalCost : null;
        return `
            <div class="graph-summary-stack">
                <div>
                    <span>${escapeHtml(tr("graph.summary.totalCost"))}</span>
                    <strong>${escapeHtml(totalCost != null ? formatMoneyFromCents(totalCost) : "-")}</strong>
                </div>
                <div>
                    <span>${escapeHtml(tr("graph.summary.directCost"))}</span>
                    <strong>${escapeHtml(directCost ? formatMoneyFromCents(directCost) : "-")}</strong>
                </div>
                <div class="is-accent">
                    <span>${escapeHtml(tr("graph.summary.savings"))}</span>
                    <strong>${escapeHtml(savings != null ? formatMoneyFromCents(savings) : "-")}</strong>
                </div>
            </div>
        `;
    }

    function buildGraphExportStage(canvasWidth, canvasHeight) {
        const stageClone = elements.graphStage.cloneNode(true);
        const overlayLayer = stageClone.querySelector("#graphOverlayLayer");
        if (overlayLayer) {
            overlayLayer.remove();
        }
        const placeholder = stageClone.querySelector("#graphPlaceholder");
        if (placeholder) {
            placeholder.remove();
        }
        stageClone.style.width = `${canvasWidth}px`;
        stageClone.style.height = `${canvasHeight}px`;
        stageClone.style.minHeight = `${canvasHeight}px`;

        const viewport = stageClone.querySelector("#graphViewport");
        if (viewport) {
            viewport.style.width = `${canvasWidth}px`;
            viewport.style.height = `${canvasHeight}px`;
            viewport.style.overflow = "hidden";
        }

        const zoomLayer = stageClone.querySelector(".graph-d3-zoom-layer");
        if (zoomLayer) {
            zoomLayer.removeAttribute("transform");
        }

        const nodeLayer = stageClone.querySelector(".graph-d3-node-layer");
        if (nodeLayer) {
            nodeLayer.style.transform = "none";
            nodeLayer.style.transformOrigin = "0 0";
            nodeLayer.style.width = `${canvasWidth}px`;
            nodeLayer.style.height = `${canvasHeight}px`;
        }

        return stageClone;
    }

    async function exportGraphImage() {
        if (!state.graph.nodes.length || !elements.graphViewport) {
            setValidationState(tr("graph.validation.empty"), "danger");
            return;
        }
        if (typeof window.html2canvas !== "function") {
            setValidationState(tr("image.libMissing"), "danger");
            return;
        }

        const buttonElement = elements.exportGraphBtn;
        const previousText = buttonElement ? buttonElement.textContent : "";
        let exportWrap = null;

        try {
            if (buttonElement) {
                buttonElement.disabled = true;
                buttonElement.textContent = tr("image.generating");
            }

            const startNode = getNodeById((state.graph.meta && state.graph.meta.start_node_id) || "");
            const endNode = getNodeById((state.graph.meta && state.graph.meta.end_node_id) || "");
            const fromName = startNode ? getNodeTitle(startNode) : tr("graph.node.fallback");
            const toName = endNode ? getNodeTitle(endNode) : tr("graph.node.fallback");
            const svgElement = elements.graphViewport.querySelector("svg");
            const canvasWidth = Math.max(
                Number((svgElement && svgElement.getAttribute("width")) || 0),
                Number(elements.graphViewport.scrollWidth || 0),
                960
            );
            const canvasHeight = Math.max(
                Number((svgElement && svgElement.getAttribute("height")) || 0),
                Number(elements.graphViewport.scrollHeight || 0),
                640
            );

            exportWrap = document.createElement("div");
            exportWrap.className = "graph-export-shell";
            exportWrap.style.position = "fixed";
            exportWrap.style.left = "-99999px";
            exportWrap.style.top = "0";
            exportWrap.style.width = `${canvasWidth + 40}px`;
            exportWrap.style.padding = "20px";

            const head = document.createElement("div");
            head.className = "graph-export-head";
            head.innerHTML = `
                <div class="graph-export-title">${escapeHtml(tr("image.titleFromTo", { from: fromName, to: toName }))}</div>
                <div class="graph-export-subtitle">${escapeHtml(tr("image.titleSubtitle"))}</div>
            `;
            exportWrap.appendChild(head);

            const summaryBlock = document.createElement("div");
            summaryBlock.className = "graph-export-summary";
            summaryBlock.innerHTML = buildGraphExportSummaryHtml();
            exportWrap.appendChild(summaryBlock);

            const stageWrap = document.createElement("div");
            stageWrap.className = "graph-export-stage";
            stageWrap.style.width = `${canvasWidth}px`;
            stageWrap.style.height = `${canvasHeight}px`;
            stageWrap.appendChild(buildGraphExportStage(canvasWidth, canvasHeight));
            exportWrap.appendChild(stageWrap);

            const footer = document.createElement("div");
            footer.className = "graph-export-footer";
            footer.innerHTML = [
                `<div>${escapeHtml(tr("image.disclaimer"))}</div>`,
                `<div>${escapeHtml(tr("image.authorLabel"))}：${escapeHtml(tr("image.authorName"))} ｜ ${escapeHtml(tr("image.dateLabel"))}：${escapeHtml(getGraphExportDateText())} ｜ ${escapeHtml(tr("image.qqLabel"))}：567712733</div>`
            ].join("");
            exportWrap.appendChild(footer);

            document.body.appendChild(exportWrap);
            await new Promise((resolve) => window.setTimeout(resolve, 60));

            const canvas = await window.html2canvas(exportWrap, {
                backgroundColor: "#ffffff",
                scale: 2,
                useCORS: true,
                logging: false,
                scrollX: 0,
                scrollY: -window.scrollY
            });
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
            if (!blob) {
                throw new Error("empty_blob");
            }

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = getGraphExportFileName();
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);

            if (buttonElement) {
                buttonElement.textContent = tr("image.success");
                window.setTimeout(function () {
                    buttonElement.textContent = previousText;
                }, 1800);
            }
        } catch (error) {
            setValidationState(tr("image.failed"), "danger");
            if (buttonElement) {
                buttonElement.textContent = previousText;
            }
        } finally {
            if (buttonElement) {
                buttonElement.disabled = false;
            }
            if (exportWrap && exportWrap.parentNode) {
                exportWrap.parentNode.removeChild(exportWrap);
            }
        }
    }

    function canReachNode(fromNodeId, targetNodeId) {
        if (fromNodeId === targetNodeId) {
            return true;
        }
        const visited = new Set([fromNodeId]);
        const queue = [fromNodeId];
        while (queue.length) {
            const currentNodeId = queue.shift();
            const nextNodeIds = getOutgoingEdges(currentNodeId).map((edge) => edge.to_node_id);
            for (const nextNodeId of nextNodeIds) {
                if (nextNodeId === targetNodeId) {
                    return true;
                }
                if (!visited.has(nextNodeId)) {
                    visited.add(nextNodeId);
                    queue.push(nextNodeId);
                }
            }
        }
        return false;
    }

    function canConnectNodes(fromNode, toNode) {
        if (!fromNode || !toNode || fromNode.id === toNode.id) {
            return false;
        }
        if (toNode.node_role === "start") {
            return false;
        }
        if (hasEdge(fromNode.id, toNode.id)) {
            return false;
        }
        const fromShipId = getNodeOutputShipId(fromNode);
        const toShipId = getNodeInputShipId(toNode);
        if (!fromShipId || !toShipId || fromShipId !== toShipId) {
            return false;
        }
        if (isNodeInGraph(toNode) && fromNode.path_kind === "branch" && toNode.path_kind === "branch") {
            const fromRoot = getBranchRootNode(fromNode);
            const toRoot = getBranchRootNode(toNode);
            if (fromRoot && toRoot && fromRoot.id !== toRoot.id) {
                return false;
            }
        }
        if (canReachNode(toNode.id, fromNode.id)) {
            return false;
        }
        return true;
    }

    function getHumanizedSuggestions(anchorNode) {
        const existingSegmentKeys = getExistingSegmentKeys();
        const candidates = state.branchCandidates.filter((candidate) => {
            return !existingSegmentKeys.has(getSegmentKey(candidate.from_id, candidate.to_id));
        });
        if (!candidates.length || !anchorNode) {
            return [];
        }
        return candidates.map((candidate, index) => ({
            key: `${candidate.candidate_id}-${index}`,
            title: getCandidateTitle(candidate),
            candidate,
        }));
    }

    function createSuggestionCardHtml(item) {
        const candidate = item.candidate;
        return `
            <article class="suggestion-card">
                <div class="suggestion-card-head">
                    <div class="suggestion-card-title">${escapeHtml(item.title)}</div>
                    <div class="suggestion-card-meta">
                        <span>${escapeHtml(translateSourceLabel(candidate.source_key))}</span>
                    </div>
                </div>
                <div class="suggestion-card-details">
                    <span><em>${escapeHtml(tr("graph.suggestion.metric.target"))}</em><strong>${formatMoneyFromCents(candidate.target_msrp_cents || 0)}</strong></span>
                    <span><em>${escapeHtml(tr("graph.suggestion.metric.cost"))}</em><strong>${formatMoneyFromCents(candidate.price_cents || 0)}</strong></span>
                    <span><em>${escapeHtml(tr("graph.suggestion.metric.savings"))}</em><strong>${formatMoneyFromCents(candidate.savings_cents || 0)}</strong></span>
                </div>
                <button class="candidate-btn" type="button" data-suggestion-candidate-id="${escapeHtml(candidate.candidate_id)}">${escapeHtml(tr("graph.suggestion.add"))}</button>
            </article>
        `;
    }

    function renderInspector() {
        const anchorNode = getNodeById(state.selectedAnchorNodeId);
        if (!anchorNode) {
            elements.nodeInspector.classList.add("is-hidden");
            return;
        }

        elements.nodeInspector.classList.remove("is-hidden");
        renderInspectorTabs();
        elements.nodeInspectorTitle.textContent = getNodeTitle(anchorNode);
        if (elements.nodeInspectorDesc) {
            elements.nodeInspectorDesc.textContent = "";
            elements.nodeInspectorDesc.classList.add("is-hidden");
        }
        if (elements.branchDeleteActionRow) {
            elements.branchDeleteActionRow.classList.toggle("is-hidden", anchorNode.path_kind !== "branch");
        }
        if (elements.recommendFilterButtons) {
            elements.recommendFilterButtons.forEach((buttonElement) => {
                buttonElement.classList.toggle("is-active", buttonElement.dataset.recommendKind === state.recommendKind);
            });
        }
        renderBranchForms(anchorNode);

        const suggestions = getHumanizedSuggestions(anchorNode);

        if (!suggestions.length) {
            const loadingText = state.pending.loadingCandidates
                ? tr("graph.recommend.loading")
                : tr("graph.recommend.none");
            elements.nodeSuggestionList.innerHTML = `<div class="empty-state">${loadingText}</div>`;
            elements.toggleSuggestionExpandBtn.classList.add("is-hidden");
        } else {
            elements.nodeSuggestionList.innerHTML = suggestions.map(createSuggestionCardHtml).join("");
            elements.nodeSuggestionList.querySelectorAll("[data-suggestion-candidate-id]").forEach((buttonElement) => {
                buttonElement.addEventListener("click", function () {
                    const candidate = state.branchCandidates.find((item) => item.candidate_id === buttonElement.dataset.suggestionCandidateId);
                    if (candidate) {
                        appendSuggestedCandidate(candidate);
                    }
                });
            });
            elements.toggleSuggestionExpandBtn.classList.add("is-hidden");
        }

        positionInspector(anchorNode);
    }

    function renderBranchForms(anchorNode) {
        const minMsrp = getNodeOutputMsrpCents(anchorNode);
        const isSameAnchor = state.formAnchorNodeId === anchorNode.id;
        const selectableShips = getSelectableTargetShips(minMsrp);
        const selectableShipIds = new Set(selectableShips.map((ship) => Number(ship.id)));
        const availableHangarItems = getAvailableHangarItemsForAnchor(anchorNode);
        const previousManualTargetId = isSameAnchor ? Number(elements.manualTargetShipSelect.value || 0) : 0;
        const previousManualHangarIndex = isSameAnchor ? String(elements.manualHangarSelect.value || "") : "";
        const previousAutoTargetId = isSameAnchor ? Number(elements.autoTargetShipSelect.value || 0) : 0;
        const nextManualTargetId = selectableShipIds.has(previousManualTargetId) ? previousManualTargetId : 0;
        const nextManualHangarIndex = previousManualHangarIndex !== ""
            && Number(previousManualHangarIndex) >= 0
            && Number(previousManualHangarIndex) < availableHangarItems.length
            ? previousManualHangarIndex
            : "";
        const fallbackAutoTargetId = getDefaultAutoTargetShip(anchorNode);
        const nextAutoTargetId = selectableShipIds.has(previousAutoTargetId)
            ? previousAutoTargetId
            : fallbackAutoTargetId;

        state.formAnchorNodeId = anchorNode.id;
        elements.manualHangarSelect.innerHTML = getHangarOptionsHtml(availableHangarItems, nextManualHangarIndex);
        elements.manualHangarSelect.disabled = availableHangarItems.length === 0;
        elements.manualTargetShipSelect.innerHTML = getShipOptionsHtml(minMsrp, nextManualTargetId);
        elements.autoTargetShipSelect.innerHTML = getShipOptionsHtml(minMsrp, nextAutoTargetId);
        if (!isSameAnchor) {
            elements.manualHangarSelect.value = "";
            elements.manualCostInput.value = "";
            elements.manualUsedWbInput.checked = false;
        }
        elements.autoBuildRouteBtn.disabled = state.pending.autoBuilding;
        elements.autoBuildRouteBtn.textContent = state.pending.autoBuilding ? tr("graph.auto.calculating") : tr("graph.auto.build");
    }

    function renderInspectorTabs() {
        const visibleTabs = elements.inspectorTabs.filter((buttonElement) => !buttonElement.hidden);
        if (!visibleTabs.some((buttonElement) => buttonElement.dataset.inspectorTab === state.activeInspectorTab)) {
            state.activeInspectorTab = visibleTabs.length ? visibleTabs[0].dataset.inspectorTab : "manual";
        }
        elements.inspectorTabs.forEach((buttonElement) => {
            buttonElement.classList.toggle("is-active", buttonElement.dataset.inspectorTab === state.activeInspectorTab);
        });
        elements.inspectorPanels.forEach((panelElement) => {
            panelElement.classList.toggle("is-active", panelElement.dataset.inspectorPanel === state.activeInspectorTab);
        });
    }

    function positionInspector(anchorNode) {
        const panelWidth = elements.nodeInspector ? Math.max(Number(elements.nodeInspector.offsetWidth || 0), 360) : 360;
        const panelHeight = elements.nodeInspector ? Math.max(Number(elements.nodeInspector.offsetHeight || 0), 420) : 420;
        const transform = state.viewport.transform || { x: 0, y: 0, k: 1 };
        const nodeWidth = anchorNode.layout ? Number(anchorNode.layout.width || DEFAULT_NODE_WIDTH) : DEFAULT_NODE_WIDTH;
        const nodeHeight = anchorNode.layout ? Number(anchorNode.layout.height || DEFAULT_NODE_HEIGHT) : DEFAULT_NODE_HEIGHT;
        const nodeVisualWidth = nodeWidth * transform.k;
        const nodeVisualHeight = nodeHeight * transform.k;
        const visibleRight = elements.graphStage.clientWidth;
        const visibleBottom = elements.graphStage.clientHeight;
        const nodeCenter = getNodeCenter(anchorNode);
        const canvasX = nodeCenter.x * transform.k + transform.x;
        const canvasY = nodeCenter.y * transform.k + transform.y;
        let left = canvasX + (nodeVisualWidth / 2) + 18;
        let top = canvasY - (nodeVisualHeight / 2) + 8;

        if (left + panelWidth > visibleRight - 18) {
            left = canvasX - (nodeVisualWidth / 2) - panelWidth - 18;
        }
        left = Math.min(Math.max(left, 16), visibleRight - panelWidth - 16);
        top = Math.min(Math.max(top, 16), visibleBottom - panelHeight - 16);

        elements.nodeInspector.style.left = `${left}px`;
        elements.nodeInspector.style.top = `${top}px`;
    }

    function validateGraph() {
        if (!state.graph.nodes.length) {
            setValidationState(tr("graph.validation.empty"), null);
            return;
        }
        const graphStats = getGraphStats();

        if (!graphStats.hasCompletePath) {
            setValidationState(tr("graph.validation.incomplete"), "danger");
            return;
        }
        const branchNodeCount = state.graph.nodes.filter((node) => node.path_kind === "branch").length;
        if (branchNodeCount) {
            setValidationState(tr("graph.validation.branchComplete", { count: branchNodeCount }), "success");
            return;
        }
        setValidationState(tr("graph.validation.ready"), "warning");
    }

    function resetSuggestionState() {
        state.branchCandidates = [];
        state.branchCandidatesAnchorNodeId = null;
        state.branchCandidatesKind = state.recommendKind;
        state.suggestionsExpanded = false;
    }

    function handleAnchorSelection(nodeId, options) {
        state.selectedAnchorNodeId = nodeId;
        const sameAnchor = state.branchCandidatesAnchorNodeId
            && state.branchCandidatesAnchorNodeId === nodeId
            && state.branchCandidatesKind === state.recommendKind;
        if (!sameAnchor) {
            resetSuggestionState();
        }
        if (state.formAnchorNodeId !== nodeId) {
            state.activeInspectorTab = "manual";
        }
        renderGraph();
        validateGraph();
        setLoadingState("loadingCandidates", false);
        if (!(options && options.skipAutoLoad) && !sameAnchor && state.activeInspectorTab === "recommend") {
            loadBranchCandidates(nodeId);
        }
    }

    function closeInspector() {
        state.selectedAnchorNodeId = null;
        resetSuggestionState();
        state.formAnchorNodeId = null;
        renderGraph();
        validateGraph();
    }

    function hydrateGraphSeed(graphSeed) {
        state.graph = {
            nodes: (graphSeed.nodes || []).map((node) => {
                const nextNode = { ...node };
                if (nextNode.node_kind === "upgrade") {
                    const fromShip = state.ships.find((ship) => Number(ship.id) === Number(nextNode.from_id));
                    nextNode.from_msrp_cents = fromShip ? Number(fromShip.msrp_cents || 0) : Number(nextNode.from_msrp_cents || 0);
                }
                ensureLayoutSize(nextNode);
                return nextNode;
            }),
            edges: (graphSeed.edges || []).map((edge) => ({ ...edge })),
            meta: graphSeed.meta || null,
        };
        state.branchCounter = state.graph.nodes.filter((node) => node.path_kind === "branch").length;
        state.edgeCounter = state.graph.edges.length;
        state.actionHistory = [];
        state.redoHistory = [];
        state.formAnchorNodeId = null;
    }

    async function generateGraphSeed() {
        let payload = null;
        try {
            payload = getCurrentPayloadBase();
        } catch (error) {
            setValidationState(error.message || tr("graph.error.baseSettings"), "danger");
            return;
        }
        if (!payload.from_id || !payload.to_id) {
            setValidationState(tr("graph.error.selectShips"), "danger");
            return;
        }
        if (payload.from_id === payload.to_id) {
            setValidationState(tr("graph.error.sameShip"), "danger");
            return;
        }

        setLoadingState("generating", true);
        setValidationState(tr("graph.loading.seed"), "warning");

        try {
            const response = await fetch("/api/prototype/graph-seed", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || tr("graph.error.seedFailed"));
            }

            hydrateGraphSeed(data.graph_seed);
            state.host.payloadSignature = getPayloadSignature(payload);
            resetSuggestionState();
            state.selectedAnchorNodeId = null;
            renderGraph();
            validateGraph();
        } catch (error) {
            setValidationState(error.message || tr("graph.error.seedFailed"), "danger");
        } finally {
            setLoadingState("generating", false);
        }
    }

    async function loadBranchCandidates(anchorNodeId) {
        const requestNodeId = anchorNodeId || state.selectedAnchorNodeId;
        const requestKind = state.recommendKind;
        const anchorNode = getNodeById(requestNodeId);
        if (!anchorNode) {
            setValidationState(tr("graph.error.selectNode"), "danger");
            return;
        }

        const anchorShipId = getNodeOutputShipId(anchorNode);
        if (!anchorShipId) {
            setValidationState(tr("graph.error.noOutput"), "danger");
            return;
        }

        let payload = null;
        try {
            payload = {
                ...getCurrentPayloadBase(),
                anchor_ship_id: anchorShipId,
                branch_target_ship_id: null,
                candidate_kind: requestKind,
            };
        } catch (error) {
            setValidationState(error.message || tr("graph.error.baseSettings"), "danger");
            return;
        }

        setLoadingState("loadingCandidates", true);
        setValidationState(tr("graph.loading.candidates"), "warning");
        renderInspector();

        try {
            const response = await fetch("/api/prototype/branch-candidates", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || tr("graph.error.candidatesFailed"));
            }

            if (state.selectedAnchorNodeId !== requestNodeId || state.recommendKind !== requestKind) {
                return;
            }
            state.branchCandidates = data.candidates || [];
            state.branchCandidatesAnchorNodeId = requestNodeId;
            state.branchCandidatesKind = data.candidate_kind || requestKind;
            state.suggestionsExpanded = false;
            renderInspector();
            if (state.branchCandidates.length) {
                setValidationState(tr("graph.validation.candidatesReady", { count: state.branchCandidates.length }), "success");
            } else {
                setValidationState(tr("graph.validation.noCandidates"), "warning");
            }
        } catch (error) {
            resetSuggestionState();
            setValidationState(error.message || tr("graph.error.candidatesFailed"), "danger");
        } finally {
            setLoadingState("loadingCandidates", false);
            if (state.selectedAnchorNodeId === requestNodeId) {
                renderInspector();
            }
        }
    }

    function createBranchNode(candidate, anchorNode) {
        state.branchCounter += 1;
        const fromMsrp = Number(candidate.from_msrp_cents || getNodeOutputMsrpCents(anchorNode) || 0);
        const branchRootNode = anchorNode.path_kind === "branch" ? getBranchRootNode(anchorNode) : anchorNode;
        return {
            id: `branch-node-${state.branchCounter}`,
            node_kind: "upgrade",
            node_role: "normal",
            path_kind: "branch",
            primary_index: null,
            branch_root_id: branchRootNode ? branchRootNode.id : anchorNode.id,
            branch_depth: Number(anchorNode.branch_depth || 0) + 1,
            branch_order: state.branchCounter,
            from_id: candidate.from_id,
            to_id: candidate.to_id,
            ship_id: candidate.from_id,
            output_ship_id: candidate.to_id,
            from_label: candidate.from_label,
            to_label: candidate.to_label,
            title: candidate.title,
            subtitle: candidate.source_key,
            from_msrp_cents: fromMsrp,
            msrp_cents: candidate.target_msrp_cents,
            standard_cost_cents: candidate.standard_cost_cents,
            price_cents: candidate.price_cents,
            savings_cents: candidate.savings_cents,
            used_wb: candidate.used_wb,
            wb_source: candidate.source_key,
            wb_price_cents: candidate.wb_price_cents,
            layout: {
                left: 0,
                top: 0,
                width: DEFAULT_NODE_WIDTH,
                height: DEFAULT_NODE_HEIGHT,
            },
        };
    }

    function buildCandidateFromManual(anchorNode, targetShip, costCents, usedWb, sourceMode) {
        const fromShipId = getNodeOutputShipId(anchorNode);
        const fromShip = getShipById(fromShipId);
        const fromMsrp = getNodeOutputMsrpCents(anchorNode);
        const targetMsrp = Number(targetShip.msrp_cents || 0);
        const standardCost = Math.max(0, targetMsrp - fromMsrp);
        const fromLabel = fromShip ? getShipLabel(fromShip) : getNodeTitle(anchorNode);
        const toLabel = getShipLabel(targetShip);
        const sourceKey = sourceMode === "hangar"
            ? (usedWb ? tr("graph.source.hangarWb") : tr("graph.source.hangarCcu"))
            : (usedWb ? tr("graph.source.manualWb") : tr("graph.source.manualCcu"));
        return {
            candidate_id: `manual-${Date.now()}-${fromShipId}-${targetShip.id}`,
            from_id: fromShipId,
            to_id: Number(targetShip.id),
            from_label: fromLabel,
            to_label: toLabel,
            title: `${fromLabel} → ${toLabel}`,
            source_key: sourceKey,
            from_msrp_cents: fromMsrp,
            target_msrp_cents: targetMsrp,
            standard_cost_cents: standardCost,
            price_cents: costCents,
            savings_cents: standardCost - costCents,
            used_wb: usedWb,
            wb_price_cents: usedWb ? fromMsrp + costCents : null,
        };
    }

    function buildCandidateFromSeedStep(step, fallbackIndex) {
        const fromId = Number(step.from_id || 0);
        const toId = Number(step.to_id || 0);
        const fromShip = getShipById(fromId);
        const toShip = getShipById(toId);
        const sourceKey = step.used_wb ? tr("graph.source.historyWb") : tr("graph.source.standardCcu");
        const fromLabel = fromShip ? getShipLabel(fromShip) : (step.from_name_zh || step.from_name || "");
        const toLabel = toShip ? getShipLabel(toShip) : (step.to_name_zh || step.to_name || "");
        return {
            candidate_id: `auto-${Date.now()}-${fallbackIndex}-${fromId}-${toId}`,
            from_id: fromId,
            to_id: toId,
            from_label: fromLabel,
            to_label: toLabel,
            title: `${fromLabel} → ${toLabel}`,
            source_key: sourceKey,
            from_msrp_cents: Number(step.from_msrp || (fromShip ? fromShip.msrp_cents : 0) || 0),
            target_msrp_cents: Number(step.to_msrp || (toShip ? toShip.msrp_cents : 0) || 0),
            standard_cost_cents: Number(step.standard_cost || 0),
            price_cents: Number(step.actual_cost || 0),
            savings_cents: Number(step.savings || 0),
            used_wb: Boolean(step.used_wb),
            wb_price_cents: step.wb_price == null ? null : Number(step.wb_price || 0),
        };
    }

    function buildCandidateFromGraphNode(node, fallbackIndex) {
        return {
            candidate_id: `auto-node-${Date.now()}-${fallbackIndex}-${node.from_id}-${node.to_id}`,
            from_id: Number(node.from_id || 0),
            to_id: Number(node.to_id || node.output_ship_id || 0),
            from_label: node.from_label || "",
            to_label: node.to_label || "",
            title: getNodeTitle(node),
            source_key: node.subtitle || (node.used_wb ? tr("graph.source.historyWb") : tr("graph.source.standardCcu")),
            from_msrp_cents: Number(node.from_msrp_cents || 0),
            target_msrp_cents: Number(node.msrp_cents || 0),
            standard_cost_cents: Number(node.standard_cost_cents || 0),
            price_cents: Number(node.price_cents || 0),
            savings_cents: Number(node.savings_cents || 0),
            used_wb: Boolean(node.used_wb),
            wb_price_cents: node.wb_price_cents == null ? null : Number(node.wb_price_cents || 0),
        };
    }

    function addEdge(fromNodeId, toNodeId, edgeKind) {
        if (hasEdge(fromNodeId, toNodeId)) {
            return null;
        }
        state.edgeCounter += 1;
        const edge = {
            id: `graph-edge-${state.edgeCounter}`,
            from_node_id: fromNodeId,
            to_node_id: toNodeId,
            edge_kind: edgeKind || "branch",
        };
        state.graph.edges.push(edge);
        return edge;
    }

    function appendSuggestedCandidate(candidate) {
        const anchorNode = getNodeById(state.branchCandidatesAnchorNodeId || state.selectedAnchorNodeId);
        if (!anchorNode) {
            setValidationState(tr("graph.error.selectNode"), "danger");
            return;
        }

        const previewNode = createBranchNode(candidate, anchorNode);
        if (!canConnectNodes(anchorNode, previewNode)) {
            setValidationState(tr("graph.error.candidateNotAttach"), "danger");
            return;
        }

        state.graph.nodes.push(previewNode);
        const edge = addEdge(anchorNode.id, previewNode.id, "branch");
        pushGraphAction({
            type: "add-node",
            nodeId: previewNode.id,
            edgeId: edge ? edge.id : null,
            previousSelectedNodeId: anchorNode.id,
            focusNodeId: previewNode.id,
            nodes: [{ ...previewNode }],
            edges: edge ? [{ ...edge }] : [],
        });
        resetSuggestionState();
        selectAndFocusNode(previewNode.id);
    }

    function appendCandidateChain(anchorNode, candidates) {
        let currentNode = anchorNode;
        let lastNode = null;
        const addedNodeIds = [];
        const addedEdgeIds = [];
        candidates.forEach((candidate) => {
            const nextNode = createBranchNode(candidate, currentNode);
            if (!canConnectNodes(currentNode, nextNode)) {
                return;
            }
            state.graph.nodes.push(nextNode);
            const edge = addEdge(currentNode.id, nextNode.id, "branch");
            addedNodeIds.push(nextNode.id);
            if (edge) {
                addedEdgeIds.push(edge.id);
            }
            currentNode = nextNode;
            lastNode = nextNode;
        });
        if (!addedNodeIds.length) {
            setValidationState(tr("graph.error.noAppend"), "warning");
            return;
        }
        pushGraphAction({
            type: "add-chain",
            nodeIds: addedNodeIds,
            edgeIds: addedEdgeIds,
            previousSelectedNodeId: anchorNode.id,
            focusNodeId: lastNode ? lastNode.id : anchorNode.id,
            nodes: state.graph.nodes
                .filter((node) => addedNodeIds.includes(node.id))
                .map((node) => ({ ...node })),
            edges: state.graph.edges
                .filter((edge) => addedEdgeIds.includes(edge.id))
                .map((edge) => ({ ...edge })),
        });
        resetSuggestionState();
        selectAndFocusNode(lastNode.id);
    }

    function appendManualCandidate() {
        const anchorNode = getNodeById(state.selectedAnchorNodeId);
        const targetShipId = Number(elements.manualTargetShipSelect.value || 0);
        const targetShip = getShipById(targetShipId);
        if (!anchorNode || !targetShip) {
            setValidationState(tr("graph.error.manualMissing"), "danger");
            return;
        }
        const costCents = Math.round(Number(elements.manualCostInput.value || 0) * 100);
        const hangarItem = getSelectedManualHangarItem(anchorNode);
        const candidate = buildCandidateFromManual(
            anchorNode,
            targetShip,
            costCents,
            elements.manualUsedWbInput.checked,
            hangarItem ? "hangar" : "manual"
        );
        appendCandidateChain(anchorNode, [candidate]);
    }

    async function autoBuildRouteFromAnchor() {
        const anchorNode = getNodeById(state.selectedAnchorNodeId);
        const targetShipId = Number(elements.autoTargetShipSelect.value || 0);
        if (!anchorNode || !targetShipId) {
            setValidationState(tr("graph.error.autoMissing"), "danger");
            return;
        }
        let payload = null;
        try {
            payload = {
                ...getCurrentPayloadBase(),
                from_id: getNodeOutputShipId(anchorNode),
                to_id: targetShipId,
            };
        } catch (error) {
            setValidationState(error.message || tr("graph.error.baseSettings"), "danger");
            return;
        }
        if (!payload.from_id || payload.from_id === payload.to_id) {
            setValidationState(tr("graph.error.autoInvalid"), "danger");
            return;
        }
        state.pending.autoBuilding = true;
        renderInspector();
        setValidationState(tr("graph.loading.auto"), "warning");
        try {
            const response = await fetch("/api/prototype/graph-seed", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || tr("graph.error.autoFailed"));
            }
            const steps = ((data.result || {}).steps || []);
            const candidates = steps.length
                ? steps.map(buildCandidateFromSeedStep)
                : ((data.graph_seed || {}).nodes || [])
                    .filter((node) => node.node_kind === "upgrade")
                    .map(buildCandidateFromGraphNode);
            appendCandidateChain(anchorNode, candidates);
        } catch (error) {
            setValidationState(error.message || tr("graph.error.autoFailed"), "danger");
        } finally {
            state.pending.autoBuilding = false;
            renderInspector();
        }
    }

    function collectSubtreeNodeIds(rootNodeId) {
        const visited = new Set();
        const queue = [rootNodeId];
        while (queue.length) {
            const currentNodeId = queue.shift();
            if (!currentNodeId || visited.has(currentNodeId)) {
                continue;
            }
            visited.add(currentNodeId);
            getOutgoingEdges(currentNodeId).forEach((edge) => {
                if (!visited.has(edge.to_node_id)) {
                    queue.push(edge.to_node_id);
                }
            });
        }
        return visited;
    }

    function deleteSelectedBranchSubtree() {
        const anchorNode = getNodeById(state.selectedAnchorNodeId);
        if (!anchorNode || anchorNode.path_kind !== "branch") {
            setValidationState(tr("graph.error.branchDeleteMissing"), "danger");
            return;
        }

        const removedNodeIds = collectSubtreeNodeIds(anchorNode.id);
        if (!removedNodeIds.size) {
            return;
        }

        const parentNodeId = (getIncomingEdges(anchorNode.id)[0] || {}).from_node_id || null;
        const removedNodes = state.graph.nodes
            .filter((node) => removedNodeIds.has(node.id))
            .map((node) => ({ ...node }));
        const removedEdges = state.graph.edges
            .filter((edge) => removedNodeIds.has(edge.from_node_id) || removedNodeIds.has(edge.to_node_id))
            .map((edge) => ({ ...edge }));

        state.graph.edges = state.graph.edges.filter((edge) => !removedNodeIds.has(edge.from_node_id) && !removedNodeIds.has(edge.to_node_id));
        state.graph.nodes = state.graph.nodes.filter((node) => !removedNodeIds.has(node.id));
        state.selectedAnchorNodeId = parentNodeId;
        pushGraphAction({
            type: "delete-branch-subtree",
            nodeIds: Array.from(removedNodeIds),
            previousSelectedNodeId: anchorNode.id,
            focusNodeId: parentNodeId,
            nodes: removedNodes,
            edges: removedEdges,
        });
        resetSuggestionState();
        preserveViewportAfterDataChange();
        validateGraph();
    }

    function undoLastGraphAction() {
        const action = state.actionHistory.pop();
        if (!action) {
            updateHistoryButtonState();
            return;
        }

        if (action.type === "add-node" || action.type === "add-chain") {
            const removedNodeIds = new Set(action.type === "add-chain" ? action.nodeIds : [action.nodeId]);
            let changed = true;
            while (changed) {
                changed = false;
                state.graph.edges.forEach((edge) => {
                    const targetNode = getNodeById(edge.to_node_id);
                    if (removedNodeIds.has(edge.from_node_id) && targetNode && targetNode.path_kind === "branch" && !removedNodeIds.has(edge.to_node_id)) {
                        removedNodeIds.add(edge.to_node_id);
                        changed = true;
                    }
                });
            }
            state.graph.edges = state.graph.edges.filter((edge) => !removedNodeIds.has(edge.from_node_id) && !removedNodeIds.has(edge.to_node_id));
            state.graph.nodes = state.graph.nodes.filter((node) => !removedNodeIds.has(node.id));
            state.actionHistory = state.actionHistory.filter((item) => {
                return !removedNodeIds.has(item.nodeId) && !removedNodeIds.has(item.sourceNodeId) && !removedNodeIds.has(item.targetNodeId);
            });
            state.selectedAnchorNodeId = action.previousSelectedNodeId || null;
        } else if (action.type === "delete-branch-subtree") {
            (action.nodes || []).forEach((node) => {
                if (!getNodeById(node.id)) {
                    state.graph.nodes.push({ ...node });
                }
            });
            (action.edges || []).forEach((edge) => {
                if (!state.graph.edges.some((item) => item.id === edge.id)) {
                    state.graph.edges.push({ ...edge });
                }
            });
            state.selectedAnchorNodeId = action.previousSelectedNodeId || action.focusNodeId || null;
        }

        state.redoHistory.push({
            ...action,
            nodes: (action.nodes || []).map((node) => ({ ...node })),
            edges: (action.edges || []).map((edge) => ({ ...edge })),
        });
        resetSuggestionState();
        renderGraph();
        validateGraph();
        updateHistoryButtonState();
        if (state.selectedAnchorNodeId && state.activeInspectorTab === "recommend") {
            loadBranchCandidates(state.selectedAnchorNodeId);
        }
    }

    function redoLastGraphAction() {
        const action = state.redoHistory.pop();
        if (!action) {
            updateHistoryButtonState();
            return;
        }

        if (action.type === "add-node" || action.type === "add-chain") {
            (action.nodes || []).forEach((node) => {
                if (!getNodeById(node.id)) {
                    state.graph.nodes.push({ ...node });
                }
            });
            (action.edges || []).forEach((edge) => {
                if (!state.graph.edges.some((item) => item.id === edge.id)) {
                    state.graph.edges.push({ ...edge });
                }
            });
            state.selectedAnchorNodeId = action.focusNodeId || null;
        } else if (action.type === "delete-branch-subtree") {
            const removedNodeIds = new Set((action.nodeIds || []).map((nodeId) => nodeId));
            state.graph.edges = state.graph.edges.filter((edge) => !removedNodeIds.has(edge.from_node_id) && !removedNodeIds.has(edge.to_node_id));
            state.graph.nodes = state.graph.nodes.filter((node) => !removedNodeIds.has(node.id));
            state.selectedAnchorNodeId = action.focusNodeId || null;
        }

        state.actionHistory.push({
            ...action,
            nodes: (action.nodes || []).map((node) => ({ ...node })),
            edges: (action.edges || []).map((edge) => ({ ...edge })),
        });
        resetSuggestionState();
        renderGraph();
        validateGraph();
        updateHistoryButtonState();
        if (state.selectedAnchorNodeId && state.activeInspectorTab === "recommend") {
            loadBranchCandidates(state.selectedAnchorNodeId);
        }
    }

    function clearBranches() {
        if (!state.graph.nodes.length) {
            return;
        }
        state.graph.nodes = state.graph.nodes.filter((node) => node.path_kind !== "branch");
        state.graph.edges = state.graph.edges.filter((edge) => {
            if (edge.edge_kind !== "primary") {
                return false;
            }
            return Boolean(getNodeById(edge.from_node_id) && getNodeById(edge.to_node_id));
        });
        resetSuggestionState();
        state.actionHistory = [];
        state.redoHistory = [];
        state.selectedAnchorNodeId = null;
        renderGraph();
        validateGraph();
    }

    function focusPrimary() {
        const rootNodeId = state.graph.meta && state.graph.meta.start_node_id;
        state.pendingFocusNodeId = rootNodeId || null;
        renderGraph();
        validateGraph();
    }

    function setZoom(nextZoom) {
        if (!state.d3.svg || !state.d3.zoom || !state.viewport.transform) {
            return;
        }
        const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(nextZoom.toFixed(2))));
        const centerX = elements.graphStage.clientWidth / 2;
        const centerY = elements.graphStage.clientHeight / 2;
        const current = state.viewport.transform;
        const scale = zoom / current.k;
        const nextTransform = d3.zoomIdentity
            .translate(centerX - (centerX - current.x) * scale, centerY - (centerY - current.y) * scale)
            .scale(zoom);
        state.d3.svg.transition().duration(160).call(state.d3.zoom.transform, nextTransform);
    }

    function zoomBy(delta) {
        setZoom(state.viewport.zoom + delta);
    }

    function isCanvasPanTarget(target) {
        return Boolean(target && !target.closest(".graph-node, .node-inspector, button, select, input, a"));
    }

    function bindEvents() {
        elements.generateGraphBtn.addEventListener("click", generateGraphSeed);
        // 这些按钮在新布局里可能被移除，事件绑定前需要判空，避免中断后续交互初始化。
        if (elements.focusPrimaryBtn) {
            elements.focusPrimaryBtn.addEventListener("click", focusPrimary);
        }
        if (elements.clearBranchesBtn) {
            elements.clearBranchesBtn.addEventListener("click", clearBranches);
        }
        elements.undoGraphBtn.addEventListener("click", undoLastGraphAction);
        if (elements.redoGraphBtn) {
            elements.redoGraphBtn.addEventListener("click", redoLastGraphAction);
        }
        if (elements.exportGraphBtn) {
            elements.exportGraphBtn.addEventListener("click", exportGraphImage);
        }
        if (elements.graphFullscreenBtn) {
            elements.graphFullscreenBtn.addEventListener("click", toggleGraphEditorFullscreen);
        }
        if (elements.branchDeleteBtn) {
            elements.branchDeleteBtn.addEventListener("click", deleteSelectedBranchSubtree);
        }
        if (elements.manualHangarSelect) {
            elements.manualHangarSelect.addEventListener("change", applyManualHangarSelection);
        }
        elements.manualTargetShipSelect.addEventListener("change", clearManualHangarSelectionOnManualEdit);
        elements.manualCostInput.addEventListener("input", clearManualHangarSelectionOnManualEdit);
        elements.manualUsedWbInput.addEventListener("change", clearManualHangarSelectionOnManualEdit);
        elements.manualAddBtn.addEventListener("click", appendManualCandidate);
        elements.autoBuildRouteBtn.addEventListener("click", autoBuildRouteFromAnchor);
        elements.inspectorTabs.forEach((buttonElement) => {
            buttonElement.addEventListener("click", function () {
                state.activeInspectorTab = buttonElement.dataset.inspectorTab || "manual";
                renderInspectorTabs();
                if (
                    state.activeInspectorTab === "recommend"
                    && state.selectedAnchorNodeId
                    && (
                        state.branchCandidatesAnchorNodeId !== state.selectedAnchorNodeId
                        || state.branchCandidatesKind !== state.recommendKind
                    )
                ) {
                    loadBranchCandidates(state.selectedAnchorNodeId);
                }
            });
        });
        if (elements.recommendFilterButtons) {
            elements.recommendFilterButtons.forEach((buttonElement) => {
                buttonElement.addEventListener("click", function () {
                    const nextKind = buttonElement.dataset.recommendKind === "wb_only" ? "wb_only" : "all";
                    if (state.recommendKind === nextKind) {
                        return;
                    }
                    state.recommendKind = nextKind;
                    resetSuggestionState();
                    renderInspector();
                    if (state.activeInspectorTab === "recommend" && state.selectedAnchorNodeId) {
                        loadBranchCandidates(state.selectedAnchorNodeId);
                    }
                });
            });
        }
        elements.zoomOutBtn.addEventListener("click", function () {
            zoomBy(-ZOOM_STEP);
        });
        elements.zoomInBtn.addEventListener("click", function () {
            zoomBy(ZOOM_STEP);
        });
        elements.graphStage.addEventListener("click", function (event) {
            if (state.viewport.didPan || Date.now() < state.viewport.suppressClickUntil) {
                return;
            }
            if (!state.selectedAnchorNodeId || !isCanvasPanTarget(event.target)) {
                return;
            }
            closeInspector();
        });
        if (elements.toggleSuggestionExpandBtn) {
            elements.toggleSuggestionExpandBtn.addEventListener("click", function () {
                state.suggestionsExpanded = !state.suggestionsExpanded;
                preserveViewportAfterDataChange();
            });
        }
        window.addEventListener("resize", function () {
            if (!state.graph.nodes.length) {
                return;
            }
            renderGraph();
            validateGraph();
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && state.ui.editorFullscreen) {
                setGraphEditorFullscreen(false);
            }
        });
    }

    async function init() {
        state.host.embedded = typeof window.getWbGraphContext === "function";
        elements.graphResultPanel = document.getElementById("graphResultPanel");
        elements.generateGraphBtn = document.getElementById("generateGraphBtn");
        elements.anchorSummary = document.getElementById("anchorSummary");
        elements.anchorModePill = document.getElementById("anchorModePill");
        elements.summaryTotalCost = document.getElementById("summaryTotalCost");
        elements.summaryDirectCost = document.getElementById("summaryDirectCost");
        elements.summarySavings = document.getElementById("summarySavings");
        elements.validationBox = document.getElementById("validationBox");
        elements.graphStage = document.getElementById("graphStage");
        elements.graphPlaceholder = document.getElementById("graphPlaceholder");
        elements.focusPrimaryBtn = document.getElementById("focusPrimaryBtn");
        elements.clearBranchesBtn = document.getElementById("clearBranchesBtn");
        elements.undoGraphBtn = document.getElementById("undoGraphBtn");
        elements.redoGraphBtn = document.getElementById("redoGraphBtn");
        elements.exportGraphBtn = document.getElementById("exportGraphBtn");
        elements.graphFullscreenBtn = document.getElementById("graphFullscreenBtn");
        elements.zoomOutBtn = document.getElementById("zoomOutBtn");
        elements.zoomInBtn = document.getElementById("zoomInBtn");
        elements.zoomReadout = document.getElementById("zoomReadout");
        elements.graphViewport = document.getElementById("graphViewport");
        elements.graphOverlayLayer = document.getElementById("graphOverlayLayer");
        elements.nodeInspector = document.getElementById("nodeInspector");
        elements.nodeInspectorTitle = document.getElementById("nodeInspectorTitle");
        elements.nodeInspectorDesc = document.getElementById("nodeInspectorDesc");
        elements.branchDeleteActionRow = document.getElementById("branchDeleteActionRow");
        elements.branchDeleteBtn = document.getElementById("branchDeleteBtn");
        elements.nodeSuggestionList = document.getElementById("nodeSuggestionList");
        elements.toggleSuggestionExpandBtn = document.getElementById("toggleSuggestionExpandBtn");
        elements.recommendFilterButtons = Array.from(document.querySelectorAll("[data-recommend-kind]"));
        elements.manualHangarSelect = document.getElementById("manualHangarSelect");
        elements.manualTargetShipSelect = document.getElementById("manualTargetShipSelect");
        elements.manualCostInput = document.getElementById("manualCostInput");
        elements.manualUsedWbInput = document.getElementById("manualUsedWbInput");
        elements.manualAddBtn = document.getElementById("manualAddBtn");
        elements.autoTargetShipSelect = document.getElementById("autoTargetShipSelect");
        elements.autoBuildRouteBtn = document.getElementById("autoBuildRouteBtn");
        const graphRoot = document.getElementById("graphResultPanel") || document;
        elements.inspectorTabs = Array.from(graphRoot.querySelectorAll("[data-inspector-tab]"));
        elements.inspectorPanels = Array.from(graphRoot.querySelectorAll("[data-inspector-panel]"));

        bindEvents();
        updateFullscreenButtonState();

        try {
            refreshEmbeddedContext();
            setValidationState(tr("graph.ready"), "success");
        } catch (error) {
            setValidationState(error.message || tr("graph.error.initFailed"), "danger");
        }

        window.WbGraphEditor = {
            refreshFromHost() {
                refreshEmbeddedContext();
                state.formAnchorNodeId = null;
                if (state.graph.nodes.length) {
                    renderGraph();
                    validateGraph();
                    if (hasEmbeddedPayloadChanged()) {
                        setValidationState(tr("graph.validation.contextChanged"), "warning");
                    }
                }
            },
            refreshLanguage() {
                setLoadingState("generating", state.pending.generating);
                updateFullscreenButtonState();
                state.formAnchorNodeId = null;
                if (state.graph.nodes.length) {
                    renderGraph();
                    validateGraph();
                } else {
                    updateSummary();
                    updateAnchorSummary();
                    updateHistoryButtonState();
                    renderInspector();
                    setValidationState(tr("graph.validation.empty"), null);
                }
            },
            exportImage: exportGraphImage,
            generateGraphSeed,
        };
    }

    init();
})();
